import { expect, test } from '@playwright/test';

test('新規ゲームのオープニングが自動進行し、停止・手動送り・スキップ後に操作へ戻る', async ({
  page,
}, testInfo) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.getByRole('textbox', { name: 'なまえ' })).toHaveCount(0);
  const lookRows = page.locator('.nq-step-options');
  await expect(lookRows).toHaveCount(1);
  await expect(lookRows.getByRole('button', { name: /^たいけい：/ })).toHaveCount(4);
  for (const row of await lookRows.all()) {
    const label = await row.locator(':scope > span').boundingBox();
    const picker = await row.locator(':scope > div').boundingBox();
    expect(label!.y + label!.height).toBeLessThanOrEqual(picker!.y);
  }
  await page.screenshot({ path: testInfo.outputPath('journey-setup.png'), fullPage: true });
  // 3Dの初回描画中でも、ブラウザ内で自動送り前の最初のせりふを記録する。
  const [firstLine] = await Promise.all([
    page.waitForFunction(
      () => {
        const first = document.querySelector('.nq-cutscene[data-scene-index="0"]');
        return first?.querySelector('.nq-cutscene-next') && first.textContent;
      },
      undefined,
      { timeout: 120_000 },
    ),
    page.getByRole('button', { name: 'はじめる' }).click(),
  ]);
  expect(await firstLine.jsonValue()).toMatch(/おはよう|読めない|読よめない/);
  const scene = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  await expect(scene).toBeVisible();
  await expect(scene.locator('canvas.nq-cutscene-stage[data-rendered="true"]')).toBeVisible({
    timeout: 30_000,
  });
  await expect(scene).toHaveAttribute('data-scene-index', '0');
  await expect
    .poll(async () => Number(await scene.getAttribute('data-scene-index')), { timeout: 20_000 })
    .toBeGreaterThan(0);

  await page.getByRole('button', { name: 'オート ON' }).click();
  await expect(page.getByRole('button', { name: 'オート OFF' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('opening-desktop.png'), fullPage: true });

  const pausedIndex = await scene.getAttribute('data-scene-index');
  await page.waitForTimeout(2_400);
  await expect(scene).toHaveAttribute('data-scene-index', pausedIndex ?? '0');

  await page.getByRole('button', { name: 'つぎの せりふへ' }).click();
  await page.getByRole('button', { name: 'つぎの せりふへ' }).click();
  await expect(scene).not.toHaveAttribute('data-scene-index', pausedIndex ?? '0');

  await page.setViewportSize({ width: 480, height: 720 });
  await expect(scene).toBeVisible();
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  await expect
    .poll(() => scene.locator('.nq-cutscene-stage').boundingBox())
    .toEqual({
      x: 0,
      y: 0,
      width: 480,
      height: 720,
    });
  await page.screenshot({ path: testInfo.outputPath('opening-narrow.png'), fullPage: true });
  await page.setViewportSize({ width: 960, height: 540 });

  await scene.getByRole('button', { name: 'スキップ' }).click();
  const namePrompt = page.getByRole('dialog', { name: /ものがたり.*(?:名前|なまえ)/ });
  await namePrompt.getByRole('textbox', { name: 'なまえ' }).fill('ハル');
  await namePrompt.getByRole('button', { name: 'これで けってい' }).click();

  await expect(scene).toBeVisible();
  await expect(scene).toHaveAttribute('data-cutscene-kind', 'opening');
  await expect(scene.locator('.nq-cutscene-stage')).toHaveAttribute('data-shot', 'aomori/19');
  await expect(scene.locator('.nq-cutscene-character-label')).toHaveCount(0);

  await scene.getByRole('button', { name: 'オート ON' }).click();
  const begin = scene.getByRole('button', { name: 'ぼうけんを はじめる' });
  for (let step = 0; step < 8 && !(await begin.isVisible()); step++) {
    await scene.getByRole('button', { name: 'つぎの せりふへ' }).click();
  }
  await expect(begin).toBeVisible();
  await expect(scene.getByRole('button', { name: 'スキップ' })).toHaveCount(0);
  await begin.click();
  await expect(scene).toHaveCount(0);
  const battleTutorial = page.locator('.nq-dlg');
  await expect(battleTutorial).toBeVisible();
  // 2行とも同じ舞台を使う。本文が最後まで表示されたのを確かめてから1回だけ送る。
  const tutorialText = battleTutorial.locator('.nq-dlg-text[aria-live="polite"]');
  await expect(tutorialText).toContainText(/そばの.*ゆれてる/, { timeout: 20_000 });
  await expect(battleTutorial.locator('.nq-dlg-next')).toBeVisible({ timeout: 20_000 });
  await expect(battleTutorial.locator('.nq-dlg-stage')).toHaveAttribute('data-shot', 'aomori/1');
  await battleTutorial.click();
  await expect(tutorialText).toContainText(/わざを.*えらぶと/, { timeout: 20_000 });
  await page.screenshot({ path: testInfo.outputPath('battle-tutorial.png'), fullPage: true });
  await battleTutorial.click();
  await expect(battleTutorial).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('nihonquest');
          request.onerror = () => reject(request.error);
          request.onsuccess = () => resolve(request.result);
        });
        const saved = await new Promise<{ progress?: { eventsDone?: string[] } } | undefined>(
          (resolve, reject) => {
            const request = database.transaction('saves').objectStore('saves').get('save:1');
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
          },
        );
        database.close();
        return saved?.progress?.eventsDone?.includes('tutorial.battle-basics') ?? false;
      }),
    )
    .toBe(true);

  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled({ timeout: 30_000 });
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1.*Lv/ }).click();
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  await expect(battleTutorial).toHaveCount(0);
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true');
  await page.keyboard.down('ArrowRight');
  const battleMessage = page.locator('.nq-box');
  await expect(battleMessage).toBeVisible({ timeout: 30_000 });
  await page.keyboard.up('ArrowRight');
  await expect(battleMessage.locator('.nq-box-next')).toBeVisible({ timeout: 30_000 });
  await expect(battleMessage.locator('.nq-box-text')).toContainText('リンゴロン');
  await battleMessage.click();
  await expect(page.locator('.nq-cmd[data-cmd="skill"]')).toBeVisible();
  await expect(page.locator('.nq-cmd[data-cmd="swap"]')).toBeDisabled();
  await expect(page.locator('.nq-cmd[data-cmd="recruit"]')).toHaveCount(0);
  await expect(page.locator('.nq-cmd[data-cmd="flee"]')).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath('aomori-first-battle.png'), fullPage: true });
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  await page.locator('[data-skill]:not(.nq-opt-off)').first().click();
  await expect(page.locator('.nq-bq')).toBeVisible({ timeout: 20_000 });
  expect(errors.filter((error) => !error.includes('favicon'))).toEqual([]);
});

test('オートOFFの物語は決定キーを押し直したときだけ進む', async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await page.getByRole('button', { name: 'はじめる' }).click();
  const scene = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  const auto = scene.getByRole('button', { name: 'オート ON' });
  await auto.focus();
  const pausedIndex = (await scene.getAttribute('data-scene-index'))!;
  await page.keyboard.press('z');
  await expect(scene.getByRole('button', { name: 'オート OFF' })).toBeFocused();
  await expect(scene).toHaveAttribute('data-scene-index', pausedIndex);
  await scene.focus();
  const completeLine = scene.locator('p[aria-live="polite"]');
  await expect(completeLine).toBeVisible({ timeout: 20_000 });
  await expect(scene.locator('.nq-cutscene-dialogue')).not.toHaveCSS('border-radius', '0px');
  await expect(scene.locator('.nq-cutscene-dialogue')).toHaveCSS('opacity', '1');
  await expect(scene.locator('.nq-cutscene-stage')).toHaveAttribute('data-rendered', 'true', {
    timeout: 30_000,
  });
  await page.screenshot({ path: info.outputPath('story-dialogue.png') });
  const index = Number(await scene.getAttribute('data-scene-index'));

  await page.keyboard.down('z');
  await expect(scene).toHaveAttribute('data-scene-index', String(index + 1));
  await expect(completeLine).toBeVisible({ timeout: 20_000 });
  await page.keyboard.down('z');
  await page.keyboard.up('z');
  await expect(scene).toHaveAttribute('data-scene-index', String(index + 1));

  await page.keyboard.press('z');
  await expect(scene).toHaveAttribute('data-scene-index', String(index + 2));

  await scene.getByRole('button', { name: 'スキップ' }).focus();
  await page.keyboard.press('z');
  await expect(scene).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'なまえ' })).toBeVisible();
});

for (const [device, viewport] of [
  ['iPhone 13', { width: 844, height: 390 }],
  ['Pixel 7', { width: 915, height: 412 }],
] as const) {
  test.describe(device, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test('横画面で3Dの舞台を表示し、タップで会話を送る', async ({ page }, testInfo) => {
      test.setTimeout(180_000);
      await page.goto('/');
      await page.getByRole('menuitem', { name: /はじめから/ }).tap();
      await page.getByRole('button', { name: /スロット 1/ }).tap();
      await page.getByRole('button', { name: 'はじめる' }).tap();

      const scene = page.getByRole('dialog', { name: 'ものがたりの シーン' });
      const art = scene.locator('.nq-cutscene-stage');
      await expect(scene).toBeVisible({ timeout: 120_000 });
      await scene.getByRole('button', { name: 'オート ON' }).tap();
      await expect(art).toHaveAttribute('data-rendered', 'true', { timeout: 30_000 });
      const index = (await scene.getAttribute('data-scene-index'))!;
      const advance = scene.getByRole('button', { name: 'つぎの せりふへ' });
      await advance.tap();
      if ((await scene.getAttribute('data-scene-index')) === index) await advance.tap();
      const nextIndex = Number(index) + 1;
      await expect(scene).toHaveAttribute('data-scene-index', String(nextIndex));

      await expect(scene.locator('p[aria-live="polite"]')).toBeVisible({ timeout: 20_000 });
      await advance.evaluate((button: HTMLButtonElement) => {
        button.click();
        button.click();
      });
      await expect(scene).toHaveAttribute('data-scene-index', String(nextIndex + 1));

      await scene.getByRole('button', { name: 'スキップ' }).tap();
      const namePrompt = page.getByRole('dialog', { name: /ものがたり.*(?:名前|なまえ)/ });
      const name = namePrompt.getByRole('textbox', { name: 'なまえ' });
      const decide = namePrompt.getByRole('button', { name: 'これで けってい' });
      if (device === 'iPhone 13') {
        await name.fill('ハル');
        await decide.tap();
      } else {
        await name.press('z');
        await expect(name).toHaveValue('z');
        await name.fill('ハル');
        await page.keyboard.press('Tab');
        await expect(decide).toBeFocused();
        await page.keyboard.press('z');
      }
      await expect(art).toHaveAttribute('data-shot', 'aomori/19');
      await scene.getByRole('button', { name: 'オート ON' }).tap();
      const begin = scene.getByRole('button', { name: 'ぼうけんを はじめる' });
      for (let step = 0; step < 8 && !(await begin.isVisible()); step++) {
        await advance.press('Enter');
      }
      await expect(begin).toBeFocused();
      if (device === 'iPhone 13') await page.keyboard.press('Enter');
      else await begin.tap();
      const tutorial = page.locator('.nq-dlg');
      await expect(tutorial).toBeVisible();
      const tutorialArt = tutorial.locator('.nq-dlg-stage');
      await expect(tutorialArt).toHaveAttribute('data-shot', 'aomori/1');
      await expect(tutorialArt).toHaveAttribute('data-rendered', 'true', { timeout: 30_000 });
      await page.screenshot({ path: testInfo.outputPath('aomori-paper-dialogue.png') });
      await tutorial.tap();
      await expect(tutorial.locator('.nq-dlg-next')).toBeVisible();
    });
  });
}
