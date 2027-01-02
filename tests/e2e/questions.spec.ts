import { inspectQuestion } from '../../src/tools/questionLayoutAudit';
import { expect, test, type Page } from '@playwright/test';

async function expectScore(page: Page, score: string) {
  const result = page.getByRole('region', { name: 'テスト結果' });
  await expect(result).toBeVisible({ timeout: 10_000 });
  await expect(result.locator('dd').first()).toHaveText(score);
}

test('choice：旧版の横長画像を正方形へ潰さず表示する', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.sansu.g1.math-1-1.d29b83d0c753');
  const image = page.locator('.nq-q-prompt-img');
  await expect(image).toBeVisible({ timeout: 20_000 });

  await expect(image).toHaveCSS('object-fit', 'contain');
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth / element.naturalHeight))
    .toBeGreaterThan(4);
});

/** Playground で picture-word のサンプル（1 問目：りんごの絵）を出す */
async function showPictureWord(page: Page) {
  await page.goto('/playground.html?q=sample.picture-word.0001');
  await expect(page.locator('.nq-q-pw')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.nq-pw-picture')).toBeVisible();
  await expect(page.locator('.nq-pw-card').first()).toHaveAttribute('aria-describedby', 'nq-question-prompt');
}

test('picture-word：絵を見て 正しい英単語を 1 回で えらぶと score 1', async ({ page }) => {
  await showPictureWord(page);
  await page.locator('.nq-pw-card', { hasText: 'apple' }).click();
  await expect(page.locator('.nq-pw-slot')).toHaveAttribute('role', 'status');
  await expectScore(page, '100%');
});

test('picture-word：1 回まちがえてから 正解すると score 0.5', async ({ page }) => {
  await showPictureWord(page);
  await page.locator('.nq-pw-card', { hasText: 'grapes' }).click();
  await expect(page.locator('.nq-pw-card-miss')).toHaveCount(1);
  await page.locator('.nq-pw-card', { hasText: 'apple' }).click({ timeout: 5_000 });
  await expectScore(page, '50%');
});

test('sort-order：カードの順位と移動ボタンの意味を読み上げ用に持つ', async ({ page }) => {
  await page.goto('/playground.html?q=sample.sort-order.0001');
  const cards = page.getByRole('listitem');
  await expect(cards.first()).toHaveAttribute('aria-posinset', '1');
  await expect(cards.first()).toHaveAttribute('aria-setsize', String(await cards.count()));
  await expect(cards.first().getByRole('button').first()).toHaveAttribute('aria-label', /ひとつ まえへ/);
  await expect(cards.first().getByRole('button').nth(1)).toHaveAttribute('aria-label', /ひとつ うしろへ/);
});

test('sort-order：カードを順に選び、選択を取り消して答えられる', async ({ page }, info) => {
  await page.goto('/playground.html?q=sample.sort-order.0001');
  const cards = page.locator('.nq-sort-card');
  const pick = (id: string) => page.locator(`.nq-sort-pick[data-card-id="${id}"]`);
  await pick('nara').click();
  await expect(cards.first().locator('.nq-sort-pick')).toHaveAttribute('data-card-id', 'nara');
  await pick('nara').press('Enter');
  await expect(pick('nara')).toHaveAttribute('aria-pressed', 'false');
  await expect(cards.first()).toContainText('はにわ');
  for (const id of ['jomon', 'kofun', 'nara']) await pick(id).click();
  await expect(page.locator('.nq-sort-pick[aria-pressed="true"]')).toHaveCount(3);
  await page.screenshot({ path: info.outputPath('sort-pick.png') });
  await page.locator('.nq-sort-submit').click();
  await expectScore(page, '100%');
});

test('pair-match：やりなおし後にキーボードで合わせると score 1', async ({ page }) => {
  await page.goto('/playground.html?q=sample.pair-match.0002');

  const card = (text: string) => page.locator('.nq-pm-card', { hasText: text });
  await expect(card('秋田')).toHaveAttribute('aria-describedby', 'nq-question-prompt');
  for (const text of ['秋田', 'きりたんぽ']) {
    await card(text).focus();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.nq-pm-matched')).toHaveCount(2);
  await page.getByRole('button', { name: 'やりなおす' }).click();
  await expect(page.locator('.nq-pm-matched')).toHaveCount(0);

  for (const text of ['秋田', 'きりたんぽ', '岩手', 'わんこそば']) {
    await card(text).focus();
    await page.keyboard.press('Enter');
  }

  await expectScore(page, '100%');
});

test('pair-match：最大6ペアが960×540の問題枠に収まる', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('/playground.html?q=sample.pair-match.0003');

  const cards = page.locator('.nq-pm-card');
  await expect(cards).toHaveCount(12);
  const insideStage = await page.locator('.nq-q-pair-match').evaluate((stage) => {
    const bounds = stage.getBoundingClientRect();
    return [...stage.querySelectorAll('.nq-pm-card')].every((card) => {
      const rect = card.getBoundingClientRect();
      return (
        rect.left >= bounds.left &&
        rect.right <= bounds.right &&
        rect.top >= bounds.top &&
        rect.bottom <= bounds.bottom
      );
    });
  });
  expect(insideStage).toBe(true);
});

test('number-build：現在値と操作部から設問を読み上げで参照できる', async ({ page }) => {
  await page.goto('/playground.html?q=sample.number-build.blocks.0001');
  const value = page.locator('.nq-nb-value');
  await expect(value).toHaveAttribute('aria-label', 'いまの すうじ 0');
  await expect(page.locator('.nq-nb-block').first()).toHaveAttribute(
    'aria-describedby',
    'nq-question-prompt',
  );
  await page.locator('.nq-nb-block').first().click();
  await expect(value).toHaveAttribute('aria-label', 'いまの すうじ 10');
  await page.locator('.nq-nb-block').first().press('Enter');
  await expect(value).toHaveAttribute('aria-label', 'いまの すうじ 20');
  await expect(page.locator('.nq-feedback')).toHaveCount(0);
});

test('number-build：23を10のまとまり2つと1のばら3つで見せる', async ({ page }) => {
  await page.goto('/playground.html?q=sansu.g1.kazu-100.ringo-blocks-0001');
  const placeValue = page.locator('.nq-nb-place-value');
  await page.getByRole('button', { name: '10を たす' }).click();
  await page.getByRole('button', { name: '10を たす' }).click();
  for (let count = 0; count < 3; count += 1) await page.getByRole('button', { name: '1を たす' }).click();
  await expect(placeValue).toHaveAttribute('aria-label', '10の まとまりが 2こ、1の ばらが 3こ');
  await expect(page.locator('.nq-nb-ten')).toHaveCount(2);
  await expect(page.locator('.nq-nb-ones img')).toHaveCount(3);
  expect(await page.locator('.pg-stage').evaluate(inspectQuestion)).toEqual([]);
});

test('number-build：数直線の矢印操作は1回ずつ進む', async ({ page }) => {
  await page.goto('/playground.html?q=sansu.g1.kazu-100.ringo-numberline-0001');
  const numberline = page.getByRole('slider');
  await expect(numberline).toHaveValue('0');
  await numberline.press('ArrowRight');
  await expect(numberline).toHaveValue('1');
  await expect(page.locator('.nq-nb-value')).toHaveAttribute('aria-label', 'いまの すうじ 1');
  await expect(page.locator('.nq-nb-tick')).toHaveCount(11);
  await expect(page.locator('.nq-nb-tick-current')).toHaveAttribute('data-value', '1');
});

test('text-input：小1算数は画面内の数字ボタンだけで答えられる', async ({ page }) => {
  await page.goto('/playground.html?q=sansu.g1.hikizan.0002');
  await expect(page.locator('.nq-input-template')).not.toContainText('□');
  const numberPad = page.getByRole('group', { name: 'すうじボタン' });
  const buttons = numberPad.getByRole('button');
  await expect(buttons).toHaveCount(12);
  await expect(buttons).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '❌', 'こたえる']);
  await expect(numberPad.getByRole('button', { name: 'こたえる', exact: true })).toBeDisabled();
  await expect(numberPad.getByRole('button', { name: '1もじ もどす' })).toHaveCount(0);
  await expect(numberPad.getByRole('button', { name: 'ぜんぶ けす' })).toHaveText('❌');
  const digitSizes = await numberPad
    .locator('button:not(.nq-input-submit)')
    .evaluateAll((elements) =>
      elements.map((element) => [
        (element as HTMLElement).offsetWidth,
        (element as HTMLElement).offsetHeight,
      ]),
    );
  expect(digitSizes.every(([width, height]) => width! >= 44 && height! >= 44)).toBe(true);
  expect(new Set(digitSizes.map((size) => size.join('x'))).size).toBe(1);
  await expect(page.getByRole('textbox', { name: 'こたえ 1' })).toHaveAttribute('inputmode', 'none');
  await expect(page.getByRole('textbox', { name: 'こたえ 1' })).toHaveCSS('outline-style', 'none');
  await expect(page.locator('.nq-input-key-hint')).toHaveCount(0);
  await numberPad.getByRole('button', { name: '5', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'こたえ 1' })).toHaveValue('5');
  await page.getByRole('button', { name: 'こたえる', exact: true }).click();
  await expect(page.getByRole('button', { name: 'つぎへ', exact: true })).toBeVisible();
});

test('text-input：複数欄は押した欄へ数字を入れられる', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.sansu.g1.math-1-2.970865a03225');
  const numberPad = page.getByRole('group', { name: 'すうじボタン' });
  const answers = page.getByRole('textbox', { name: /こたえ/ });
  await numberPad.getByRole('button', { name: '3', exact: true }).click();
  await answers.nth(1).click();
  await numberPad.getByRole('button', { name: '4', exact: true }).click();
  await expect(answers.nth(0)).toHaveValue('3');
  await expect(answers.nth(1)).toHaveValue('4');
  expect(await page.locator('.pg-stage').evaluate(inspectQuestion)).toEqual([]);
  await page.getByRole('button', { name: 'こたえる', exact: true }).click();
  await expect(page.getByRole('button', { name: 'つぎへ', exact: true })).toBeVisible();
});

test('text-input：数字を記入する問題は教科と学年によらずテンキーを表示する', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.rika.g5.sci-5-8.143d35c53ce7');
  const answerRow = page.locator('.nq-input-template');
  await expect(answerRow.locator('input')).toHaveCount(1);
  await expect(page.locator('.nq-input-entry .nq-input-suffix')).toHaveText('g');
  const numberPad = page.getByRole('group', { name: 'すうじボタン' });
  await expect(numberPad).toBeVisible();
  await numberPad.getByRole('button', { name: '1', exact: true }).click();
  await numberPad.getByRole('button', { name: '1', exact: true }).click();
  await numberPad.getByRole('button', { name: '5', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'こたえ 1' })).toHaveValue('115');
  await numberPad.getByRole('button', { name: 'ぜんぶ けす' }).click();
  await numberPad.getByRole('button', { name: '1', exact: true }).click();
  await page.getByRole('button', { name: 'こたえる', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'けっか' })).toBeVisible();
  await expect(page.locator('.nq-feedback-wrong')).toHaveText('おしい！');
});

test('text-input：回答のEnterを押し続けても採点結果が残る', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.rika.g5.sci-5-8.143d35c53ce7');
  await page.getByRole('textbox', { name: 'こたえ 1' }).fill('1');
  await page.keyboard.down('Enter');
  const next = page.getByRole('button', { name: 'つぎへ', exact: true });
  await expect(next).toBeFocused();
  await page.keyboard.down('Enter');
  await expect(next).toBeFocused();
  await expect(page.getByRole('heading', { name: 'けっか' })).toBeVisible();
  await page.keyboard.up('Enter');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'テスト結果' })).toBeVisible();
});

test('experiment：予想・操作・結果の状態を読み上げ用に持つ', async ({ page }, info) => {
  await page.goto('/playground.html?q=sample.experiment.water.0001');
  const choice = page.locator('.nq-exp-choices button').first();
  await expect(choice).toHaveAttribute('aria-describedby', 'nq-exp-predict-prompt');
  if (info.project.use.hasTouch) await choice.tap();
  else await choice.click();
  await page.getByRole('button', { name: 'ためしてみる' }).press('Enter');
  const slider = page.getByRole('slider').first();
  await expect(slider).toBeFocused();
  const original = await slider.inputValue();
  await page.keyboard.press('ArrowRight');
  await expect(slider).not.toHaveValue(original);
  await expect(slider).toHaveAttribute('aria-describedby', 'nq-question-prompt');
  await expect.poll(() => page.locator('.pg-stage').evaluate(inspectQuestion)).toEqual([]);
  await expect(page.locator('.nq-exp-control output').first()).toHaveAttribute('aria-live', 'polite');
  await page.getByRole('button', { name: 'じっけんする' }).press('Enter');
  await expect(page.locator('.nq-exp-outcome')).toHaveAttribute('role', 'status');
  await expect(page.getByRole('button', { name: /もういちど/ })).toBeFocused();
  await expect.poll(() => page.locator('.pg-stage').evaluate(inspectQuestion)).toEqual([]);
});

test('旧版の文字入力問題：複数の答えを入力して採点できる', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.rika.g5.sci-5-10.19d606f94ed5');
  await expect(page.locator('.nq-q-input')).toBeVisible({ timeout: 20_000 });
  const answers = page.getByRole('textbox', { name: /こたえ/ });
  await expect(answers).toHaveCount(3);
  await expect(answers.first()).toHaveAttribute('aria-keyshortcuts', 'Enter');
  await expect(page.locator('button.nq-input-submit')).toHaveAttribute('aria-keyshortcuts', 'Enter');
  await expect(page.locator('.nq-input-key-hint')).toHaveCount(0);
  await expect(page.locator('button.nq-input-submit')).toBeDisabled();
  await answers.nth(0).fill('1.2');
  await answers.nth(0).press('Enter');
  await expect(answers.nth(1)).toBeFocused();
  await answers.nth(1).fill('１．２');
  await answers.nth(1).press('Enter');
  await expect(answers.nth(2)).toBeFocused();
  await answers.nth(2).fill('1.2');
  await expect(page.locator('button.nq-input-submit')).toBeEnabled();
  await answers.nth(2).press('Enter');
  await expect(page.getByRole('status')).toHaveText('○ せいかい！');
  await page.getByRole('button', { name: 'つぎへ' }).click();
  await expectScore(page, '100%');
});

test('旧版の地図問題：正しい地点をクリックして採点できる', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.shakai.g3.cur-1403-01.6d0e031ce36a');
  const map = page.locator('.nq-map-tap');
  await expect(map).toBeVisible({ timeout: 20_000 });
  await map.scrollIntoViewIfNeeded();
  const box = await map.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(48);
  await map.locator('img').evaluate((img: HTMLImageElement) => img.decode());
  const picture = (await map.locator('.nq-map-marker-area').boundingBox())!;
  await page.mouse.click(picture.x + picture.width * 0.45, picture.y + picture.height * 0.7);
  await expectScore(page, '100%');
});

test('地図問題：キーボードで照準を動かして地点を決定できる', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.shakai.g3.cur-1403-01.6d0e031ce36a');
  const map = page.locator('.nq-map-tap');
  await expect(map).toBeVisible({ timeout: 20_000 });
  await expect(map).toHaveAttribute('aria-describedby', /nq-map-tap-instruction/);
  await map.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.nq-map-cursor')).toHaveAttribute('style', /left: 55%/);
  await expect(page.locator('#nq-map-tap-position')).toContainText('よこ 55%');
  await page.keyboard.press('Enter');
  await expect(page.locator('.nq-map-pick')).toBeVisible();
});

test('地図問題：座標を持たないボタン操作で照準位置を採点する', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.shakai.g3.cur-1403-01.6d0e031ce36a');
  const map = page.locator('.nq-map-tap');
  await map.focus();
  await page.keyboard.press('ArrowLeft');
  for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowDown');
  await expect(page.locator('.nq-map-cursor')).toHaveAttribute('style', /left: 45%; top: 70%/);
  await map.evaluate((button) => (button as HTMLButtonElement).click());
  await expectScore(page, '100%');
});

test('旧版の算数：復元した長さの式を見て答えられる', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.sansu.g3.math-3-9.fe60b183f57a');
  await expect(page.locator('#nq-question-prompt')).toContainText('600m + 400m');
  await page
    .locator('.nq-choice')
    .filter({ hasText: /^\d1km$/ })
    .click();
  await page.getByRole('button', { name: 'つぎへ', exact: true }).click();
  await expectScore(page, '100%');
});

test('旧版の算数：ケーキの分数を縦に表示して答えられる', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.sansu.g2.math-2-17.56b737970858');
  await expect(page.locator('.nq-q-prompt .nq-fraction')).toHaveAttribute('aria-label', '4分の1');
  await expect(page.locator('.nq-q-prompt')).not.toContainText('dfrac');
  await page.getByRole('textbox', { name: /こたえ/ }).fill('4');
  await page.locator('.nq-input-submit').click();
  await page.getByRole('button', { name: 'つぎへ', exact: true }).click();
  await expectScore(page, '100%');
});

for (const [answer, expected] of [
  ['7.60', 1],
  ['7.61', 0],
] as const) {
  test(`旧版の算数：小数 ${answer} を ${expected} と採点する`, async ({ page }) => {
    await page.goto('/playground.html?q=legacy.sansu.g3.math-3-15.1c00bc7a70f5');
    await page.getByRole('textbox', { name: /こたえ/ }).fill(answer);
    await page.locator('.nq-input-submit').click();
    await page.getByRole('button', { name: 'つぎへ', exact: true }).click();
    await expectScore(page, expected ? '100%' : '0%');
  });
}

test('旧版の算数：罫線付きの表を見て1か所ずつ答える', async ({ page }) => {
  for (const [index, answer] of ['9', '4', '5', '37', '110'].entries()) {
    const id = 'legacy.sansu.g3.math-3-7.54bfe42d11e7' + (index ? `.${index + 1}` : '');
    await page.goto(`/playground.html?q=${id}`);
    const image = page.locator('.nq-input-illustration img');
    await expect(image).toBeVisible();
    await expect(image).not.toHaveAttribute('alt', '');
    expect(await page.locator('.pg-stage').evaluate(inspectQuestion)).toEqual([]);
    const input = page.getByRole('textbox', { name: /こたえ/ });
    await expect(input).toHaveCount(1);
    await input.fill(answer);
    await page.locator('.nq-input-submit').click();
    await page.getByRole('button', { name: 'つぎへ', exact: true }).click();
    await expectScore(page, '100%');
  }
});

test('旧版の算数：狭い画面でも表と解答欄の全体を見て答えられる', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/playground.html?q=legacy.sansu.g3.math-3-7.54bfe42d11e7');
  const table = page.locator('.nq-input-illustration');
  await expect(table).toBeVisible();
  expect(await page.locator('.pg-stage').evaluate(inspectQuestion)).toEqual([]);
  await table.focus();
  await page.keyboard.press('ArrowRight');
  await expect(table).toBeFocused();
  await page.screenshot({ path: 'test-results/sansu-table-mobile.png' });
  await expect(table).toHaveCSS('overflow', 'visible');
  await page.getByRole('textbox', { name: /こたえ/ }).fill('9');
  await page.locator('.nq-input-submit').click();
  await page.getByRole('button', { name: 'つぎへ', exact: true }).click();
  await expectScore(page, '100%');
});

test('旧版の算数：時計を読み、解説を自分のペースで確認する', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/playground.html?q=sansu.g1.tokei.0002');
  await expect(page.locator('.nq-q-prompt-img')).toHaveAttribute('src', /clock-03-30\.svg$/);
  await page.locator('.nq-choice').filter({ hasText: '3じ 30ぷん' }).click();
  const feedback = page.locator('.nq-feedback-correct .nq-feedback-text');
  await expect(feedback).toHaveText('○ せいかい！');
  await expect(feedback).toHaveCSS('background-color', 'rgb(108, 192, 112)');
  await expect(page.getByRole('heading', { name: 'けっか' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'かいせつ', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'かんがえかたを みる' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'つぎへ', exact: true })).toBeFocused();
  await page.waitForTimeout(1200);
  await expect(page.locator('.nq-review')).toBeVisible();
  await page.getByRole('button', { name: 'かいせつ', exact: true }).click();
  await expect(page.locator('.nq-review p')).toContainText('3を すぎている');
  await expect(page.locator('.nq-review p')).toBeFocused();
  await expect.poll(() => page.locator('.pg-stage').evaluate(inspectQuestion)).toEqual([]);
  await page.screenshot({ path: 'test-results/sansu-clock-review.png' });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expectScore(page, '100%');
});

test('旧版の算数：入力式に読みと音声ボタンがあり答えを読み上げない', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.speechSynthesis, 'speak', {
      value: (utterance: SpeechSynthesisUtterance) => {
        document.body.dataset.lastSpeech = utterance.text;
      },
    });
  });
  await page.goto('/playground.html?q=legacy.sansu.g3.math-3-15.1c00bc7a70f5');
  await expect(page.locator('.nq-q-input ruby').first()).toBeVisible();
  await page.locator('.nq-input-speak').click();
  await expect(page.locator('body')).toHaveAttribute('data-last-speech', /センチメートル/);
  await expect(page.locator('body')).not.toHaveAttribute('data-last-speech', /7てん6/);
});
