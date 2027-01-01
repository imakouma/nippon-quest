import { expect, test } from '@playwright/test';
import { finishHeroIntroduction } from './helpers/onboarding';

test('旅立ち前に見た目を選び、物語の中で名前を決められる', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  const slot = page.getByRole('button', { name: /スロット 1/ });
  await expect(slot).toBeFocused();
  await slot.press('z');

  const setup = page.getByRole('dialog', { name: 'たびの じゅんび' });
  const avatar = setup.getByRole('img', { name: 'しゅじんこうの みため' });
  await expect(avatar).toBeVisible();
  const start = setup.getByRole('button', { name: 'はじめる' });
  await expect(setup.getByRole('combobox', { name: /がくねん/ })).toHaveCount(0);
  await expect(start).toBeEnabled();
  await expect(setup.getByText('えらんでね')).toHaveCount(0);
  const next = setup.getByRole('button', { name: 'つぎへ' });
  const back = setup.getByRole('button', { name: 'まえへ' });
  for (const labels of [
    ['たいけい：すらっと'],
    ['かみがた 2', 'かみ 2'],
    ['めの かたち 2', 'めの いろ 2'],
    ['かおの かたち 2', 'はだ 2'],
    ['ふく 2'],
  ]) {
    for (const label of labels) {
      const choice = setup.getByRole('button', { name: label, exact: true });
      if (label === 'かみがた 2') await choice.press('z');
      else await choice.click();
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
    }
    if (await next.isEnabled()) await next.press('z');
  }
  await back.click();
  await expect(setup.getByRole('button', { name: 'かおの かたち 2', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await expect(setup.getByRole('heading', { level: 3 })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(start).toBeFocused();

  await page.keyboard.press('z');
  const scene = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  await expect(scene.locator('.nq-cutscene-stage')).toHaveAttribute('data-rendered', 'true', {
    timeout: 30_000,
  });
  const menu = page.getByRole('button', { name: 'メニュー' });
  await expect(menu).toBeHidden();
  await expect(page.locator('.nq-fhud-controls')).toHaveCount(0);
  await scene.getByRole('button', { name: 'スキップ' }).click();

  const namePrompt = page.getByRole('dialog', { name: /ものがたり.*(?:名前|なまえ)/ });
  await expect(namePrompt).toBeVisible({ timeout: 30_000 });
  await expect(namePrompt).toHaveAttribute('aria-modal', 'true');
  const name = namePrompt.getByRole('textbox', { name: 'なまえ' });
  await expect(name).toBeFocused();
  const decide = namePrompt.getByRole('button', { name: 'これで けってい' });
  await expect(decide).toBeDisabled();
  await expect(namePrompt.locator('.nq-story-name-hint')).toContainText('なまえを いれると');
  await name.fill('ハル');
  await expect(decide).toBeEnabled();
  await expect(namePrompt.locator('.nq-story-name-hint')).toHaveCount(0);
  await decide.click();
  await expect(scene).toContainText('ハル');
  await finishHeroIntroduction(page);
  await expect(scene).toHaveCount(0);
  await expect(menu).toBeVisible({ timeout: 30_000 });
});
