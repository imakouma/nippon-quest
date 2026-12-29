import { expect, test, type Page } from '@playwright/test';
import type { ActionResult } from '../../src/core/battle/types';
import type { QuestionQuery } from '../../src/questions/contracts';
import type { QuestionBank } from '../../src/questions/engine';

// 実際の問題バンクから対象だけを出し、採点結果は「つぎへ」の後に戦闘から受け取る。
async function askInBattle(page: Page, id: string) {
  return page.evaluateHandle((id) => {
    const scene = window.__nq.scene.getScene('Battle') as unknown as {
      bank: QuestionBank;
      runQuestion(query: QuestionQuery, title: string, subject: string, hint: string): Promise<ActionResult>;
    };
    const question = scene.bank.get(id);
    if (!question) throw new Error(id);
    const { subject, grade, unit } = question;
    const excludeIds = scene.bank
      .subject(subject)
      .filter((other) => other.unit === unit && other.id !== id)
      .map((other) => other.id);
    const query: QuestionQuery = { subject, gradeRange: [grade, grade], units: [unit], excludeIds };
    return { result: scene.runQuestion(query, 'もんだい', subject, '') };
  }, id);
}

for (const example of [
  { name: '国語の選択', id: 'kokugo.g1.hiragana.0006', explanation: /「きって」/ },
  { name: '社会の地図', id: 'legacy.shakai.g3.cur-1403-01.e2f89bc12f06', explanation: /中央区|ちゅうおうく/ },
]) {
  test(`戦闘の${example.name}で正解・不正解ともに解説を開いてから進める`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/?debug=battle&grade=3&enemy=aomori-ringoron&lv=8');
    await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
    const dialog = page.getByRole('dialog', { name: 'もんだい' });
    for (const correct of [false, true]) {
      const battle = await askInBattle(page, example.id);
      await expect(dialog.locator('.nq-question-root')).toHaveAttribute('data-question-id', example.id);
      if (example.name === '国語の選択') {
        await dialog
          .locator('.nq-choice')
          .filter({ hasText: correct ? 'きって' : 'きつて' })
          .click();
      } else {
        // 右上の中央区・右下の博多区を、余白を含まない画像の表示領域から選ぶ。
        const map = dialog.locator('.nq-map-marker-area');
        await expect(map).toBeVisible();
        const box = (await map.boundingBox())!;
        await page.mouse.click(box.x + box.width * 0.71, box.y + box.height * (correct ? 0.35 : 0.77));
      }
      await expect(dialog.locator('.nq-feedback')).toHaveText(correct ? '○ せいかい！' : 'おしい！');
      await dialog.getByRole('button', { name: 'かいせつ' }).click();
      await expect(dialog.locator('.nq-review-panel p')).toContainText(example.explanation);
      await dialog.getByRole('button', { name: 'つぎへ' }).click();
      expect(await battle.evaluate(async ({ result }) => (await result).score)).toBe(correct ? 1 : 0);
      await battle.dispose();
      await expect(dialog).toBeHidden();
    }
  });
}
