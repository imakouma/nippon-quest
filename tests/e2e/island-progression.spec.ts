import { expect, test, type Page } from '@playwright/test';
import type { QuestionBank } from '../../src/questions/engine';
import { advanceQuestionFeedback } from './helpers/questionReview';
import { completeNewGameSetup } from './newGame';

const TOHOKU_SIGNS = ['aomori', 'iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'];

async function clickThroughDialogue(page: Page, stopWhen?: () => Promise<boolean>): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    if (stopWhen && (await stopWhen())) return;
    const dialogue = page.locator('.nq-dlg');
    if (!(await dialogue.isVisible())) return;
    await dialogue.click({ position: { x: 420, y: 410 } });
    await page.waitForTimeout(80);
  }
  throw new Error('会話をタップだけで最後まで進められませんでした');
}

async function seedTohokuBossReady(page: Page): Promise<void> {
  await page.evaluate(async (signs) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('saves', 'readwrite');
      const store = transaction.objectStore('saves');
      const get = store.get('save:3');
      get.onerror = () => reject(get.error);
      get.onsuccess = () => {
        const state = get.result;
        state.player.baseStats = { hp: 9_999, mp: 999, atk: 9_999, def: 9_999, spd: 9_999, wis: 9_999 };
        state.player.hp = 9_999;
        state.player.mp = 999;
        state.progress.areaSigns = signs;
        state.progress.islandsCleared = [];
        state.progress.counters['story.prologue'] = 1;
        state.progress.counters['story.hero-identity'] = 1;
        delete state.progress.counters['tutorial.battle-basics.pending'];
        if (!state.progress.eventsDone.includes('tutorial.battle-basics'))
          state.progress.eventsDone.push('tutorial.battle-basics');
        state.updatedAt = Date.now();
        store.put(state, 'save:3');
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  }, TOHOKU_SIGNS);
}

async function savedTohokuClear(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    const state = await new Promise<{ progress?: { islandsCleared?: string[] } } | undefined>(
      (resolve, reject) => {
        const request = database.transaction('saves').objectStore('saves').get('save:3');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
      },
    );
    database.close();
    return state?.progress?.islandsCleared?.includes('tohoku') ?? false;
  });
}

async function useCountingSkill(page: Page): Promise<void> {
  const command = page.locator('.nq-cmd[data-cmd="skill"]');
  if (await command.isVisible()) await command.click();
  await page.locator('[data-skill="sk-kazoe-giri"]').click();
  await expect(page.locator('#nq-question-prompt')).toContainText('6 をふたつにわけたもの');
  await page.locator('.nq-choice').filter({ hasText: '3 と 3' }).click();
  await advanceQuestionFeedback(page);
}

test('タップだけで東北地方ボスを倒し、再読込後もバッグ拡張と北海道解放が残る', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));

  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 30_000 });
  // 起動直後のセーブ確認によるタイトル再描画を待ってからタップする。
  await page.waitForTimeout(500);
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await expect(page.locator('.nq-save-slots')).toBeVisible();
  await page.getByRole('button', { name: /スロット 3/ }).click();
  await completeNewGameSetup(page);
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  await clickThroughDialogue(page);

  // ゲーム画面を終了してオートセーブの発生源を止めてから、E2E用の進行状態を直接注入する。
  // プレイ中に注入すると、先に作られた古いスナップショットが後着して上書きし得る。
  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled({ timeout: 30_000 });
  await seedTohokuBossReady(page);
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 3.*Lv/ }).click();
  await expect(page.getByRole('button', { name: /の ちずを ひらく$/, exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.locator('.nq-quest-objective')).toContainText('にほんちず');
  await page.getByRole('button', { name: /の ちずを ひらく$/, exact: true }).click();
  await page.getByRole('button', { name: 'にほんちず', exact: true }).click();
  await page.getByRole('button', { name: /この ちほうを くわしく みる/ }).click();

  await expect(page.locator('.nq-wmap-island-boss')).toContainText('おしろ');
  await expect(page.locator('.nq-wmap-island-boss')).toContainText('ひらいた');
  const challenge = page.locator('.nq-wmap-foot .nq-wmap-go');
  await expect(challenge).toBeVisible();
  await challenge.click();

  const yes = page.getByRole('menuitem', { name: 'はい' });
  await clickThroughDialogue(page, () => yes.isVisible());
  await yes.click();

  await expect(page.locator('.nq-box')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.nq-box-text')).toContainText('ロクフユノオウ');
  await expect(page.locator('.nq-box-next')).toBeVisible();
  await page.locator('.nq-box').click();
  // 地方クリアの検証用に、この戦闘だけ出題候補を「かぞえぎり」の実問題1件に絞る。
  // 選択肢のシャッフル、採点、技の命中とダメージは本編どおりに処理する。
  await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle');
    const bank: QuestionBank = battle.registry.get('bank');
    const question = bank.get('legacy.sansu.g1.math-1-1.1f7c6dd3b91a');
    if (!question) throw new Error('かぞえぎりの出題を読み込めませんでした');
    const BattleBank = bank.constructor as new () => QuestionBank;
    const fixture = new BattleBank();
    fixture.add(question);
    Object.assign(battle, { bank: fixture });
  });
  const skill = page.locator('.nq-cmd[data-cmd="skill"]');
  const battleDeadline = Date.now() + 90_000;
  while (Date.now() < battleDeadline && !(await page.locator('.nq-result').isVisible())) {
    if (
      (await skill.isVisible()) ||
      (await page.locator('[data-skill]:not(.nq-opt-off)').first().isVisible())
    )
      await useCountingSkill(page);
    else if (await page.locator('.nq-box-next').isVisible())
      await page
        .locator('.nq-box')
        .click({ timeout: 1_000 })
        .catch(() => undefined);
    await page.waitForTimeout(150);
  }
  await expect(page.locator('.nq-result')).toContainText(/しょうり|勝利/);
  await page.locator('[data-result-close]').click();
  // 勝利後のレベルアップ等の戦闘メッセージもタップで送る。
  for (let step = 0; step < 40 && (await page.locator('.nq-battle').isVisible()); step += 1) {
    const message = page.locator('.nq-box');
    if (await message.isVisible()) await message.click();
    await page.waitForTimeout(100);
  }
  await expect(page.locator('.nq-battle')).toHaveCount(0, { timeout: 20_000 });

  await expect(page.locator('.nq-dlg')).toBeVisible({ timeout: 20_000 });
  await page.locator('.nq-dlg').click({ position: { x: 420, y: 410 } });
  await expect(page.locator('.nq-dlg')).toContainText('なぜ おまえが');
  await page.reload();
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 3.*Lv/ }).click();
  await expect(page.locator('.nq-dlg')).toContainText('なぜ おまえが', { timeout: 20_000 });
  await clickThroughDialogue(page);
  await expect(page.locator('.nq-quest-objective')).toContainText('つぎの');
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page
    .getByLabel('メニュー')
    .getByRole('button', { name: /もちもの・へんせい/ })
    .click();
  // The contract is the unlocked 4x3 capacity, not a particular CSS pixel size.
  // Keeping this outcome-based lets the responsive layout evolve safely.
  await expect(page.locator('.nq-bag-grid .nq-bag-cell')).toHaveCount(12);
  await page.getByRole('button', { name: /とじる/ }).click();
  await expect.poll(() => savedTohokuClear(page), { timeout: 20_000 }).toBe(true);

  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled({ timeout: 30_000 });
  await page.waitForTimeout(500);
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 3.*Lv/ }).click();
  await expect(page.getByRole('button', { name: /の ちずを ひらく$/, exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole('button', { name: /の ちずを ひらく$/, exact: true }).click();
  await page.getByRole('button', { name: 'にほんちず', exact: true }).click();
  await page.getByRole('button', { name: /この ちほうを くわしく みる/ }).click();
  await expect(page.getByRole('button', { name: /(?:浄化|じょうか).*ずみ/ })).toBeDisabled();
  await page.locator('.nq-wmap-arrow').filter({ hasText: '▶' }).click();
  await expect(page.locator('.nq-wmap-aname')).toContainText('？？？');
  await expect(page.locator('.nq-wmap-island-boss')).toHaveCount(0);
  await expect(page.locator('.nq-wmap-castle')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /ここへ.*いく/ })).toBeDisabled();
  expect(errors).toEqual([]);
});
