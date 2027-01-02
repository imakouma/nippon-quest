import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { ContentManifest } from '../../src/core/content/loader';

const catalog = (JSON.parse(readFileSync('content/manifest.json', 'utf8')) as ContentManifest)
  .questionCatalog!;
const totalQuestions = catalog.totalQuestions;

// 縦スクロールバーの有無にかかわらず、実際の表示領域から横にはみ出さないことを確かめる。
async function expectNoHorizontalScroll(page: Page) {
  expect(
    await page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth - root.clientWidth;
    }),
  ).toBe(0);
}

test('選んだ問題の直接割り当て技を表示する', async ({ page }) => {
  await page.goto('/playground.html?q=kokugo.g1.bun-no-kimari.0001');
  const assignment = page.locator('.pg-skill-assignment');
  await expect(assignment).toContainText('直接割り当てられた技');
  await expect(assignment).toContainText('のつばさ');
  await expect(assignment.getByRole('link')).toHaveAttribute(
    'href',
    'https://nihon-quest-skill-library.imamurakouma623.chatgpt.site/',
  );
});

test('単元の直下に問題を表示し、検索時だけ検索結果欄を表示する', async ({ page }) => {
  await page.goto('/playground.html');
  await expect(page.locator('.pg-results')).toHaveCount(0);
  await page.locator('details[data-subject="kokugo"] > summary').click();
  await page.locator('details[data-subject="kokugo"] details[data-grade="2"] > summary').click();
  const unit = page.locator('button[data-unit="kokugo.g2.bun-no-kimari"]');
  await unit.click();
  await expect(unit.locator('../..').locator('.pg-question-row')).toHaveCount(4);
  await expect(page.locator('.pg-results')).toHaveCount(0);
  await page.locator('details.pg-filter-details > summary').click();
  await page.locator('#pg-f-text').fill('source.kokugo');
  await expect(page.locator('.pg-results')).toBeVisible();
  await expect(page.locator('.pg-results .pg-question-row').first()).toBeVisible();
  await page.locator('#pg-f-text').clear();
  await expect(page.locator('.pg-results')).toHaveCount(0);
  await expect(unit.locator('../..').locator('.pg-question-row')).toHaveCount(4);
  await unit.click();
  await expect(page.locator('.pg-question-row')).toHaveCount(0);
  await page.locator('#pg-f-text').fill('octopus（オクトパス）');
  await expect(page.locator('.pg-results .pg-question-row')).toHaveCount(1);
});

test('選んだ単元はほかの問題ファイルを待たずに開ける', async ({ page }) => {
  const unitId = 'kokugo.g2.bun-no-kimari';
  const files = catalog.subjects
    .flatMap((subject) => subject.grades.flatMap((grade) => grade.units))
    .find((unit) => unit.unit === unitId)!
    .sets.map((set) => `/content/${set.file}`);
  let release!: () => void;
  const otherFiles = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/content/question-review-first-page.json', (route) => route.fulfill({ status: 503 }));
  await page.route('**/content/question-review-index.{json,zst}', (route) => route.fulfill({ status: 503 }));
  await page.route('**/content/questions-bundle.json', (route) => route.fulfill({ status: 503 }));
  await page.route('**/content/questions/**', async (route) => {
    if (!files.includes(new URL(route.request().url()).pathname)) await otherFiles;
    await route.continue();
  });

  try {
    await page.goto('/playground.html');
    await page.locator('details[data-subject="kokugo"] > summary').click();
    await page.locator('details[data-subject="kokugo"] details[data-grade="2"] > summary').click();
    const unit = page.locator(`button[data-unit="${unitId}"]`);
    await unit.click();
    const rows = unit.locator('../..').locator('.pg-question-row');
    await expect(rows).toHaveCount(4);
    await rows.first().click();
    await expect(page.locator('.nq-q-choice').first()).toBeVisible();
    await page.getByRole('button', { name: /^すべて/ }).click();
    await expect(page.getByRole('status').filter({ hasText: /読み込んでいます/ })).toBeVisible();
    await expect(page.locator('.pg-question-row')).toHaveCount(0);
    release();
    await expect(page.locator('.pg-question-row').first()).toBeVisible();
  } finally {
    release();
    await page.unrouteAll({ behavior: 'wait' });
  }
});

test('Playground は本番ビルドで一覧を検索し、選んだ問題の詳細だけを読み込む', async ({ page }) => {
  test.skip(process.env.E2E_USE_DEV_SERVER === '1', '本番ビルドの配信を検証する');
  await page.route('**/content/questions-bundle.json', (route) => route.abort());
  const detailRequests: string[] = [];
  await page.route('**/content/questions/**', (route) => {
    detailRequests.push(new URL(route.request().url()).pathname);
    return route.continue();
  });
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/content/question-review-index.{json,zst}', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/playground.html');
  const index = page.waitForRequest('**/content/question-review-index.{json,zst}');
  await page.getByRole('button', { name: /^すべて/ }).click();
  await index;
  const rows = page.locator('.pg-question-row');
  try {
    await expect(rows).toHaveCount(200);
  } finally {
    release();
  }
  await page.locator('.pg-filter-details > summary').click();
  await page.locator('#pg-f-subject').selectOption('eigo');
  await page.locator('#pg-f-text').fill('eigo.g3.sea.0006');
  await expect(rows).toHaveCount(1);
  expect(detailRequests).toEqual([]);
  const detailFile = await rows.first().getAttribute('title');
  await rows.first().click();
  await expect(page.locator('.nq-q-pw')).toBeVisible();
  expect(detailRequests).toEqual([`/content/${detailFile}`]);
});

test('Playground は翻訳辞書の読込前に欠落警告を出さない', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text());
  });

  await page.goto('/playground.html');
  await expect(page.getByRole('link', { name: /ゲームにもどる/ })).toBeVisible({ timeout: 10_000 });

  expect(warnings.filter((message) => message.includes('[i18n] キーがありません'))).toEqual([]);
});

test('Playground は初回検索で先頭ページとマニフェストを待たずに索引を取得する', async ({ page }) => {
  test.skip(process.env.E2E_USE_DEV_SERVER === '1', '本番ビルドの配信を検証する');
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/content/manifest.json', async (route) => {
    await held;
    await route.continue();
  });
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));
  try {
    await page.goto('/playground.html', { waitUntil: 'domcontentloaded' });
    const index = page.waitForRequest('**/content/question-review-index.{json,zst}');
    await page.locator('.pg-filter-details > summary').click();
    await page.locator('#pg-f-text').fill('octopus（オクトパス）');
    await index;
    expect(requested.some((url) => url.endsWith('/content/question-review-first-page.json'))).toBe(false);
  } finally {
    release();
  }
  await expect(page.locator('.pg-results .pg-question-row')).toHaveCount(1);
});

test('Playground は圧縮索引が壊れていてもJSON索引で検索できる', async ({ page }) => {
  test.skip(process.env.E2E_USE_DEV_SERVER === '1', '本番ビルドの配信を検証する');
  await page.route('**/content/question-review-index.zst', (route) =>
    route.fulfill({ status: 200, body: 'invalid compressed data' }),
  );
  await page.route('**/content/questions-bundle.json', (route) => route.abort());
  await page.route('**/content/questions/**', (route) => route.abort());
  await page.goto('/playground.html', { waitUntil: 'domcontentloaded' });
  const fallback = page.waitForResponse('**/content/question-review-index.json');
  await page.locator('.pg-filter-details > summary').click();
  await page.locator('#pg-f-text').fill('octopus（オクトパス）');
  expect((await fallback).ok()).toBe(true);
  await expect(page.locator('.pg-results .pg-question-row')).toHaveCount(1);
});

test('英語フォルダは3年生から表示する', async ({ page }) => {
  await page.goto('/playground.html');
  const english = page.locator('details[data-subject="eigo"]');
  await english.locator(':scope > summary').click();

  await expect(english.locator('details[data-grade="1"], details[data-grade="2"]')).toHaveCount(0);
  await expect(english.locator('details[data-grade="3"]')).toBeVisible();
  await expect(english.locator('[data-unit^="eigo.g1."], [data-unit^="eigo.g2."]')).toHaveCount(0);
});

test('フォルダ未選択では問題を表示せず、選択すると表示する', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  const tree = page.getByRole('region', { name: '問題フォルダ' });
  const all = tree.getByRole('button', { name: /すべて/ });
  await expect(all).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.pg-question-row')).toHaveCount(0);
  await expect(page.locator('.pg-results')).toHaveCount(0);
  await expect(page.locator('.nq-q-choice')).toBeVisible();
  await all.click();
  await expect(page.locator('.pg-question-row').first()).toBeVisible();
  await all.click();
  await expect(all).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.pg-question-row')).toHaveCount(0);
  await all.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.pg-question-row').first()).toBeVisible();
});

test('Playground は問題を探して試すレビュー画面として表示する', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');

  await expect(page).toHaveTitle('問題レビュー — 日本クエスト');
  await expect(page.getByRole('heading', { name: '問題レビュー' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('navigation', { name: '問題を探す' })).toBeVisible();
  const filters = page.locator('details.pg-filter-details');
  await expect(filters).not.toHaveAttribute('open', '');
  await expect(page.locator('input#pg-f-text')).toBeHidden();
  await expect(page.getByRole('region', { name: '問題フォルダ' })).toBeVisible();
  await filters.locator('summary').click();
  await expect(page.locator('input#pg-f-text')).toBeVisible();
  await expect(page.getByRole('button', { name: /再読込/ })).toBeVisible();
  await expect(
    page.locator('section.pg-preview').and(page.getByRole('region', { name: '問題プレビュー' })),
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'テスト結果' })).toContainText(
    /まだ結果はありません|回答中です/,
  );

  await expect(page.locator('details.pg-technical')).toHaveCount(0);
  await expect(page.locator('select#pg-file')).toHaveCount(0);
  await expect(page.locator('textarea#pg-json')).toHaveCount(0);
});

test('Playground は選択中の実問題を同じ画面でフォーム編集できる', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  await expect(page.locator('.nq-q-choice')).toBeVisible({ timeout: 20_000 });

  await expect(page.getByRole('region', { name: '問題を編集' })).toBeVisible();
  await expect(page.getByLabel('問題 ID', { exact: true })).toHaveValue('eigo.g3.alphabet-small.0002');
  await expect(page.getByLabel('問題 ID', { exact: true })).toHaveAttribute('readonly', '');
  await expect(page.getByLabel('単元コード', { exact: true })).toHaveAttribute('readonly', '');
  await expect(page.getByRole('button', { name: /問題を編集する|問題を確認する/ })).toHaveCount(0);
  await expect(page.locator('textarea#pg-json')).toHaveCount(0);

  const prompt = page.getByLabel('問題文', { exact: true });
  await prompt.fill('へんしゅうした もんだい');
  await expect(page.getByRole('heading', { name: 'へんしゅうした もんだい' })).toBeVisible();
  await expect(prompt).toHaveValue('へんしゅうした もんだい');
});

test('選択式と記述式を変更して元に戻せる', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  const type = page.getByLabel('問題タイプ', { exact: true });
  await expect(type).toHaveValue('choice');
  page.once('dialog', (dialog) => dialog.dismiss());
  await type.selectOption('text-input');
  await expect(type).toHaveValue('choice');
  page.once('dialog', (dialog) => dialog.accept());
  await type.selectOption('text-input');
  await expect(type).toHaveValue('text-input');
  await expect(page.locator('#ed-payload-answers-0')).not.toHaveValue('');
  await expect(page.getByRole('button', { name: '保存', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: '一つもどる' }).click();
  await expect(type).toHaveValue('choice');
  for (const name of ['再生', '中断', '一つもどる', '保存']) {
    await expect(page.getByRole('button', { name, exact: true }).locator('svg')).toHaveCount(1);
  }
});

test('選択肢をドラッグで並べ替えても正解を保持し、一つもどせる', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  const first = page.getByLabel('選択肢 1', { exact: true });
  const second = page.getByLabel('選択肢 2', { exact: true });
  await expect(first).toBeVisible();
  const firstValue = await first.inputValue();
  const secondValue = await second.inputValue();
  const correctValue = await page
    .locator('.ed-choice-row')
    .filter({ has: page.locator('input[type="radio"]:checked') })
    .locator('.ed-input')
    .inputValue();
  const handle = page.getByLabel('選択肢 1をドラッグして並べ替え');
  const target = page.locator('.ed-choice-row').nth(1);
  const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  await handle.dispatchEvent('dragstart', { dataTransfer });
  await target.dispatchEvent('dragover', { dataTransfer });
  await expect(target).toHaveClass(/ed-choice-drop-target/);
  await handle.dispatchEvent('dragend', { dataTransfer });
  await expect(target).not.toHaveClass(/ed-choice-drop-target/);
  await handle.dragTo(target);
  await expect(first).toHaveValue(secondValue);
  await expect(second).toHaveValue(firstValue);
  await expect(
    page
      .locator('.ed-choice-row')
      .filter({ has: page.locator('input[type="radio"]:checked') })
      .locator('.ed-input'),
  ).toHaveValue(correctValue);
  await page.getByRole('button', { name: '一つもどる' }).click();
  await expect(first).toHaveValue(firstValue);
  await expect(second).toHaveValue(secondValue);
});

test('選択肢をキーボードで移動し、その順番を保存できる', async ({ page }) => {
  let savedChoices: string[] = [];
  await page.route('**/__nq/save-question', async (route) => {
    const body = route.request().postDataJSON();
    savedChoices = body.question.payload.choices.map((choice: { text: string }) => choice.text);
    await route.fulfill({
      json: { questions: body.expected.map((q: { id: string }) => (q.id === body.id ? body.question : q)) },
    });
  });
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  const first = page.getByLabel('選択肢 1', { exact: true });
  await expect(first).toBeVisible();
  const value = await first.inputValue();
  await expect(page.getByRole('button', { name: /選択肢 .*を(上|下)に移動/ })).toHaveCount(0);
  await page.getByLabel('選択肢 1をドラッグして並べ替え').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByLabel('選択肢 2', { exact: true })).toHaveValue(value);
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('保存しました');
  expect(savedChoices[1]).toBe(value);
});

test('記述式から選択式に変更すると問題文と正解を引き継ぐ', async ({ page }) => {
  await page.goto('/playground.html?q=legacy.sansu.g3.math-3-1.01e66a4560e3');
  const type = page.getByLabel('問題タイプ', { exact: true });
  await expect(type).toHaveValue('text-input');
  const original = await page.locator('#ed-payload-answers-0').inputValue();
  page.once('dialog', (dialog) => dialog.accept());
  await type.selectOption('choice');
  await expect(page.getByLabel('選択肢 1', { exact: true })).toHaveValue(original);
  await expect(page.getByLabel('選択肢 2', { exact: true })).toHaveValue('');
});

test('Playground は編集を一つもどせ、問題を切り替えると履歴が消える', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  const prompt = page.getByLabel('問題文', { exact: true });
  await expect(prompt).toBeVisible({ timeout: 20_000 });
  const original = await prompt.inputValue();
  const undo = page.getByRole('button', { name: '一つもどる' });
  await expect(undo).toBeDisabled();
  await prompt.fill('変更した問題文');
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(prompt).toHaveValue(original);
  await expect(undo).toBeDisabled();
  await prompt.fill('別の変更');
  await page
    .getByRole('region', { name: '問題フォルダ' })
    .getByRole('button', { name: /すべて/ })
    .click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.pg-question-row').first().click();
  await expect(undo).toBeDisabled();
});

test('Playground は保存操作で編集内容を送信し、成功を表示する', async ({ page }) => {
  await page.route('**/__nq/save-question', async (route) => {
    const body = route.request().postDataJSON() as {
      expected: { id: string }[];
      id: string;
      question: unknown;
    };
    const questions = body.expected.map((question) => (question.id === body.id ? body.question : question));
    await route.fulfill({ json: { questions } });
  });
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  const prompt = page.getByLabel('問題文', { exact: true });
  await expect(prompt).toBeVisible({ timeout: 20_000 });
  await prompt.fill('保存する問題文');
  await page.getByRole('button', { name: '保存', exact: true }).scrollIntoViewIfNeeded();
  const before = await page.locator('.pg-stage-shell').boundingBox();
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('保存しました');
  await expect(page.locator('.pg-save-toast')).toHaveCSS('position', 'fixed');
  const after = await page.locator('.pg-stage-shell').boundingBox();
  expect(after!.y).toBe(before!.y);
  await expect(page.getByRole('button', { name: '保存', exact: true })).toBeDisabled();
  await expect(page.locator('.pg-save-toast')).toHaveCount(0, { timeout: 6000 });
});

test('保存失敗の通知を表示し、下書きを保持する', async ({ page }) => {
  await page.route('**/__nq/save-question', (route) =>
    route.fulfill({ status: 400, json: { error: '競合しました' } }),
  );
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  const prompt = page.getByLabel('問題文', { exact: true });
  await prompt.fill('未保存の変更');
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.locator('.pg-save-toast[role="alert"]')).toContainText('競合しました');
  await expect(prompt).toHaveValue('未保存の変更');
  await expect(page.getByRole('button', { name: '保存', exact: true })).toBeEnabled();
});

test('Playground は編集欄の学年と制限時間で問題を試す', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  await expect(page.locator('.nq-q-choice')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#pg-grade, #pg-time-limit')).toHaveCount(0);
  await page.getByLabel('学年', { exact: true }).selectOption('2');
  await page.getByLabel('制限時間・秒', { exact: true }).fill('3');
  await page.getByRole('button', { name: '中断', exact: true }).click();
  await page.getByRole('button', { name: '再生', exact: true }).click();
  await expect(page.getByLabel('学年', { exact: true })).toHaveValue('2');
  await expect(page.getByRole('region', { name: 'テスト結果' })).toContainText('時間切れ', {
    timeout: 8_000,
  });
});

test('Playground は choice 以外も JSON を使わず項目ごとに編集できる', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.sea.0006');

  const word = page.locator('#ed-payload-words-0-text');
  await expect(word).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.nq-q-pw')).toBeVisible();
  const original = await word.inputValue();
  await word.fill(`${original}-edited`);
  await expect(word).toHaveValue(`${original}-edited`);
  await expect(page.locator('textarea#pg-json')).toHaveCount(0);
});

test('Playground の問題いちらん：全件数と先頭200問が出て、しぼりこめる', async ({ page }) => {
  await page.goto('/playground.html');
  const rows = page.locator('.pg-question-row');
  await page
    .getByRole('region', { name: '問題フォルダ' })
    .getByRole('button', { name: /すべて/ })
    .click();
  await expect(rows.first()).toBeVisible({ timeout: 20_000 });
  const allQuestionCount = await rows.count();
  expect(allQuestionCount).toBe(200);
  await expect(page.locator('.pg-results')).toHaveCount(0);
  await expect(page.locator('.pg-empty')).toContainText('先頭 200 問');
  await expect(page.locator('.pg-question-row.pg-bad')).toHaveCount(0);

  await page.locator('details.pg-filter-details > summary').click();
  await page.locator('select#pg-f-type').selectOption('picture-word');
  await expect(rows.first()).toBeVisible();
  expect(
    await rows.evaluateAll((items) => items.map((item) => item.getAttribute('data-question-type'))),
  ).toEqual(Array(await rows.count()).fill('picture-word'));
  await page.locator('input#pg-f-text').fill('eigo.g3.sea.0006');
  await expect(rows).toHaveCount(1);
  await rows.first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.nq-q-pw')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel('問題 ID', { exact: true })).toHaveValue('eigo.g3.sea.0006');
  await expect(page).toHaveURL(/\?q=eigo\.g3\.sea\.0006/);
});

test('Playground の問題ファイル読込は8並列を超えない', async ({ page }) => {
  let active = 0;
  let maximum = 0;
  await page.route('**/content/question-review-first-page.json', (route) => route.fulfill({ status: 404 }));
  await page.route('**/content/question-review-index.{json,zst}', (route) => route.fulfill({ status: 404 }));
  await page.route('**/content/questions-bundle.json', (route) => route.fulfill({ status: 404 }));
  await page.route('**/content/questions/**/*.json', async (route) => {
    active += 1;
    maximum = Math.max(maximum, active);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await route.continue();
    active -= 1;
  });

  await page.goto('/playground.html');
  await page
    .getByRole('region', { name: '問題フォルダ' })
    .getByRole('button', { name: /すべて/ })
    .click();
  await expect(page.locator('.pg-question-row')).toHaveCount(200, { timeout: 30_000 });
  expect(maximum).toBeGreaterThan(0);
  expect(maximum).toBeLessThanOrEqual(8);
});

test('Playground の問題ツリー：単元から直接問題を選び、キーボードで全件へ戻せる', async ({ page }) => {
  await page.goto('/playground.html');
  const rows = page.locator('.pg-question-row');

  const treeDetails = page.locator('details.pg-tree-details');
  const tree = page.getByRole('region', { name: '問題フォルダ' });
  await expect(treeDetails).toHaveAttribute('open', '');
  expect((await tree.boundingBox())!.height).toBeGreaterThanOrEqual(420);
  await treeDetails.locator(':scope > summary').click();
  await expect(tree).toBeHidden();
  await treeDetails.locator(':scope > summary').click();
  await expect(tree).toBeVisible();

  const all = tree.getByRole('button', {
    name: new RegExp(`すべて.*${totalQuestions}`),
  });
  await expect(all).toHaveAttribute('aria-pressed', 'false');

  const subject = tree.locator('details[data-subject="sansu"]');
  await expect(subject.locator(':scope > summary')).toContainText(/算数|さんすう/);
  const sansu = catalog.subjects.find((item) => item.subject === 'sansu')!;
  await expect(subject.locator(':scope > summary')).toContainText(String(sansu.count));
  await subject.locator(':scope > summary').click();

  const grade = subject.locator('details[data-grade="1"]');
  await expect(grade.locator(':scope > summary')).toContainText('小1');
  await expect(grade.locator(':scope > summary')).toContainText(
    String(sansu.grades.find((item) => item.grade === 1)!.count),
  );
  await grade.locator(':scope > summary').click();

  await grade.locator('.pg-original-math-folders > summary').click();
  const unit = grade.locator('button[data-unit="sansu.g1.kazu-100"]');
  const unitData = sansu.grades
    .find((item) => item.grade === 1)!
    .units.find((item) => item.unit === 'sansu.g1.kazu-100')!;
  await expect(unit).toHaveAccessibleDescription(`${unitData.count}問`);
  await unit.click();
  await expect(unit).toHaveAttribute('aria-pressed', 'true');
  await expect(tree.getByText('set-001.json')).toHaveCount(0);
  await expect(rows).toHaveCount(unitData.count);
  await expect(rows.first().locator('strong')).not.toBeEmpty();
  await expect(rows.locator('.pg-question-options').first()).toBeVisible();
  await expect(rows.first().locator('.pg-question-facts, .pg-id')).toHaveCount(0);
  await expect(page.locator('.pg-question-explanation')).toHaveCount(0);
  expect(await rows.evaluateAll((items) => items.map((item) => item.getAttribute('title')))).toEqual(
    unitData.sets.flatMap((set) => Array(set.count).fill(set.file)),
  );

  await grade.locator(':scope > summary').click();
  await expect(rows).toHaveCount(0);

  await all.focus();
  await page.keyboard.press('Enter');
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(rows).toHaveCount(200, { timeout: 30_000 });
});

test('Playground の問題ツリー：教科と学年はそれぞれ一つずつ開く', async ({ page }) => {
  await page.goto('/playground.html');
  const tree = page.getByRole('region', { name: '問題フォルダ' });
  const kokugo = tree.locator('details[data-subject="kokugo"]');
  const sansu = tree.locator('details[data-subject="sansu"]');
  await kokugo.locator(':scope > summary').click();
  const grade1 = kokugo.locator('details[data-grade="1"]');
  const grade2 = kokugo.locator('details[data-grade="2"]');
  await grade1.locator(':scope > summary').click();
  await grade2.locator(':scope > summary').click();
  await expect(grade1).not.toHaveAttribute('open', '');
  await expect(grade2).toHaveAttribute('open', '');
  await sansu.locator(':scope > summary').click();
  await expect(kokugo).not.toHaveAttribute('open', '');
  await expect(sansu).toHaveAttribute('open', '');
  const sansuGrade = sansu.locator('details[data-grade="1"]');
  await sansuGrade.locator(':scope > summary').click();
  await expect(grade2).not.toHaveAttribute('open', '');
  await expect(sansuGrade).toHaveAttribute('open', '');
});

test('複数ファイルに分かれた単元もまとめて表示する', async ({ page }) => {
  await page.goto('/playground.html');
  await page.locator('details[data-subject="kokugo"] > summary').click();
  await page.locator('details[data-subject="kokugo"] details[data-grade="1"] > summary').click();
  await page.locator('button[data-unit="kokugo.g1.legacy-jpn-1-1"]').click();
  await expect(page.locator('.pg-question-row').first()).toBeVisible();
  const files = await page
    .locator('.pg-question-row')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('title')));
  expect(files).toContain('questions/kokugo/g1/legacy-jpn-1-1/set-001.json');
  expect(files).toContain('questions/kokugo/g1/legacy-jpn-1-1/set-002.json');
});

test('漢字の単元を国語から分けて表示する', async ({ page }) => {
  await page.goto('/playground.html');
  const kokugo = page.locator('details[data-subject="kokugo"]');
  const kanji = page.locator('details[data-subject="kanji"]');
  await expect(kanji.locator(':scope > summary')).toContainText('漢字');
  await kokugo.locator(':scope > summary').click();
  await kokugo.locator('details[data-grade="2"] > summary').click();
  await expect(kokugo.locator('button[data-unit="kokugo.g2.kanji"]')).toHaveCount(0);
  await expect(kokugo.locator('button[data-unit="kokugo.g2.bun-no-kimari"]')).toBeVisible();
  await kanji.locator(':scope > summary').click();
  await kanji.locator('details[data-grade="2"] > summary').click();
  const secondGrade = kanji.locator('details[data-grade="2"]');
  const reading = secondGrade.locator('details[data-kanji-category="reading"]');
  const writing = secondGrade.locator('details[data-kanji-category="writing"]');
  const other = secondGrade.locator('details[data-kanji-category="review"]');
  await reading.locator(':scope > summary').click();
  const onyomi = reading.locator('details[data-kanji-reading-kind="on"]');
  const kunyomi = reading.locator('details[data-kanji-reading-kind="kun"]');
  await expect(onyomi.locator(':scope > summary')).toContainText('音読み');
  await expect(kunyomi.locator(':scope > summary')).toContainText('訓読み');
  await onyomi.locator(':scope > summary').click();
  const gradeTwoRows = page.locator('.pg-question-row');
  await expect(gradeTwoRows.first()).toBeVisible();
  expect(await gradeTwoRows.count()).toBeGreaterThanOrEqual(160);
  await writing.locator(':scope > summary').click();
  await expect(reading).not.toHaveAttribute('open', '');
  await expect(writing.locator('button[data-unit]')).toHaveCount(0);
  await expect(page.locator('.pg-question-row')).toHaveCount(160);
  await expect(other.locator(':scope > summary')).toContainText('その他');
  await other.locator(':scope > summary').click();
  const otherFiles = await page
    .locator('.pg-question-row')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('title')));
  expect(otherFiles.length).toBeGreaterThan(0);
  expect(otherFiles.every((file) => file?.startsWith('questions/kokugo/g2/'))).toBe(true);
});

test('漢字の書き問題は一覧に問題ごとの漢字を表示する', async ({ page }) => {
  await page.goto('/playground.html');
  const grade = page.locator('details[data-subject="kanji"] details[data-grade="1"]');
  await page.locator('details[data-subject="kanji"] > summary').click();
  await grade.locator(':scope > summary').click();
  await grade.locator('details[data-kanji-category="writing"] > summary').click();

  const rows = grade.locator('.pg-question-row[title="questions/kokugo/g1/kanji-writing/set-001.json"]');
  await expect(rows.nth(0).locator('strong')).toContainText('一');
  await expect(rows.nth(1).locator('strong')).toContainText('九');
  await expect(rows.nth(2).locator('strong')).toContainText('下');
  await expect(rows.filter({ has: page.locator('strong', { hasText: '右' }) })).toHaveCount(1);
  await expect(rows.filter({ has: page.locator('strong', { hasText: '雨' }) })).toHaveCount(1);

  await rows.nth(0).click();
  await expect(page.locator('.pg-preview h2')).toContainText('一');
});

test('小1の読みを音読みと訓読みに分けて表示する', async ({ page }) => {
  await page.goto('/playground.html');
  const kanji = page.locator('details[data-subject="kanji"]');
  await kanji.locator(':scope > summary').click();
  await kanji.locator('details[data-grade="1"] > summary').click();
  const reading = kanji.locator('details[data-grade="1"] details[data-kanji-category="reading"]');
  await reading.locator(':scope > summary').click();
  const onyomi = reading.locator('details[data-kanji-reading-kind="on"]');
  const kunyomi = reading.locator('details[data-kanji-reading-kind="kun"]');
  await onyomi.locator(':scope > summary').click();
  const rows = reading.locator('.pg-question-row');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThanOrEqual(80);
  await kunyomi.locator(':scope > summary').click();
  await expect(onyomi).not.toHaveAttribute('open', '');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThanOrEqual(80);
});

test('その他に四字熟語と対義語・類義語のフォルダを表示する', async ({ page }) => {
  await page.goto('/playground.html');
  const kanji = page.locator('details[data-subject="kanji"]');
  await kanji.locator(':scope > summary').click();

  const grade5 = kanji.locator('details[data-grade="5"]');
  await grade5.locator(':scope > summary').click();
  const other5 = grade5.locator('details[data-kanji-category="review"]');
  await other5.locator(':scope > summary').click();
  await expect(other5.locator('details[data-kanji-other-kind="relation"] > summary')).toContainText(
    '対義語・類義語',
  );

  const grade6 = kanji.locator('details[data-grade="6"]');
  await grade6.locator(':scope > summary').click();
  const other6 = grade6.locator('details[data-kanji-category="review"]');
  await other6.locator(':scope > summary').click();
  await expect(other6.locator('details[data-kanji-other-kind="idiom"] > summary')).toContainText('四字熟語');
});

for (const status of [404, 405]) {
  test(`Playground: フォルダ構成APIがない静的公開先（${status}）でも標準フォルダを閲覧できる`, async ({
    page,
  }) => {
    await page.route('**/__nq/folder-state', (route) =>
      route.fulfill({ status, contentType: 'text/html', body: '<html>Not available</html>' }),
    );
    await page.goto('/playground.html');
    await page.locator('details[data-subject="kokugo"] > summary').click();
    await page.locator('details[data-subject="kokugo"] details[data-grade="2"] > summary').click();
    const unit = page.locator('button[data-unit="kokugo.g2.bun-no-kimari"]');
    await unit.click();
    await expect(unit.locator('../..').locator('.pg-question-row')).toHaveCount(4);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '構成を保存', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'フォルダを元に戻す' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'フォルダを追加', exact: true })).toHaveCount(0);
  });
}

for (const status of [200, 403, 500]) {
  test(`Playground: フォルダ構成APIの不正な応答（${status}）は警告する`, async ({ page }) => {
    await page.route('**/__nq/folder-state', (route) => route.fulfill({ status, body: '' }));
    await page.goto('/playground.html');
    await expect(page.getByRole('alert')).toHaveText('フォルダ構成を読み込めませんでした');
    await expect(page.getByRole('button', { name: '構成を保存', exact: true })).toBeDisabled();
  });
}

test('Playground: フォルダ構成APIの保存エラーは静的公開先として無視しない', async ({ page }) => {
  await page.route('**/__nq/folder-state', (route) =>
    route.request().postDataJSON().action === 'read'
      ? route.fulfill({
          json: { revision: 0, layout: { folders: [], assignments: {}, hidden: [] }, snapshots: [] },
        })
      : route.fulfill({ status: 405, body: '' }),
  );
  await page.goto('/playground.html');
  await page.getByRole('button', { name: '構成を保存', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('フォルダ構成を保存できませんでした');
  await expect(page.getByLabel('保存した構成に戻す')).toBeDisabled();
});

test('Playground：漢字カテゴリの削除ボタンは見出しの右端に収まり、キャンセルしても開いたまま', async ({
  page,
}, testInfo) => {
  const state = { revision: 0, layout: { folders: [], assignments: {}, hidden: [] }, snapshots: [] };
  let writes = 0;
  await page.route('**/__nq/folder-state', (route) => {
    if (route.request().postDataJSON().action === 'write') writes++;
    return route.fulfill({ json: state });
  });
  await page.goto('/playground.html');
  const kanji = page.locator('details[data-subject="kanji"]');
  await kanji.locator(':scope > summary').click();
  const grade = kanji.locator('details[data-grade="1"]');
  await grade.locator(':scope > summary').click();
  const reading = grade.locator('details[data-kanji-category="reading"]');
  const summary = reading.locator(':scope > summary');
  await summary.click();
  const remove = reading.locator(':scope > .pg-folder-actions button');
  await expect(remove).toBeEnabled({ timeout: 30_000 });
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const row = await summary.boundingBox();
    const button = await remove.boundingBox();
    const count = await summary.locator('.pg-tree-count').boundingBox();
    expect(row).not.toBeNull();
    expect(button).not.toBeNull();
    expect(count).not.toBeNull();
    expect(button!.y).toBeGreaterThanOrEqual(row!.y);
    expect(button!.y + button!.height).toBeLessThanOrEqual(row!.y + row!.height);
    expect(button!.x + button!.width).toBeLessThanOrEqual(row!.x + row!.width);
    expect(count!.x + count!.width).toBeLessThanOrEqual(button!.x);
  }
  await summary.focus();
  await page.keyboard.press('Tab');
  await expect(remove).toBeFocused();
  let confirmationShown = false;
  page.once('dialog', (dialog) => {
    confirmationShown = dialog.type() === 'confirm';
    void dialog.dismiss();
  });
  await page.keyboard.press('Enter');
  expect(confirmationShown).toBe(true);
  await expect(reading).toHaveAttribute('open', '');
  await expect(reading.locator('details[data-kanji-reading-kind="on"]')).toBeVisible();
  expect(writes).toBe(0);
  await page.screenshot({ path: testInfo.outputPath('folder-alignment.png') });
  await summary.click();
  await expect(reading).not.toHaveAttribute('open', '');
  await expect(remove).toBeHidden();
});

test('学年の下にフォルダを作り、削除した構成を復元できる', async ({ page }) => {
  let state = { revision: 0, layout: { folders: [], assignments: {}, hidden: [] }, snapshots: [] };
  await page.route('**/__nq/folder-state', async (route) => {
    const request = route.request().postDataJSON();
    if (request.action === 'write') state = { ...request.state, revision: state.revision + 1 };
    await route.fulfill({ json: state });
  });
  await page.goto('/playground.html');
  const english = page.locator('details[data-subject="eigo"]');
  await english.locator(':scope > summary').click();
  const grade = english.locator('details[data-grade="3"]');
  await grade.locator(':scope > summary').click();
  page.once('dialog', (dialog) => dialog.accept('練習'));
  await grade.getByRole('button', { name: 'フォルダを追加', exact: true }).click();
  const folder = grade.locator('details.pg-custom-folder').filter({ hasText: '練習' });
  await expect(folder).toBeVisible();
  await grade.locator('button[data-unit="eigo.g3.alphabet-small"]').click();
  const first = grade.locator('.pg-question-row').first();
  await first.click();
  await grade.getByLabel(/^移動先:/).selectOption({ label: '練習' });
  await folder.locator(':scope > summary').click();
  await folder.getByRole('button', { name: '問題を表示' }).click();
  await expect(folder.locator('.pg-question-row')).toHaveCount(1);
  await page.getByRole('button', { name: '構成を保存' }).click();
  await expect(page.getByLabel('保存した構成に戻す').locator('option')).toHaveCount(2);
  page.once('dialog', (dialog) => dialog.accept());
  await folder.getByRole('button', { name: '削除', exact: true }).click();
  await expect(folder).toHaveCount(0);
  await expect(grade.getByRole('button', { name: /未整理/ })).toBeVisible();
  await page.reload();
  await english.locator(':scope > summary').click();
  await grade.locator(':scope > summary').click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('保存した構成に戻す').selectOption({ index: 1 });
  await expect(folder).toBeVisible();
});

test('読みフォルダを削除しても元に戻せる', async ({ page }) => {
  let state = { revision: 0, layout: { folders: [], assignments: {}, hidden: [] }, snapshots: [] };
  await page.route('**/__nq/folder-state', async (route) => {
    const request = route.request().postDataJSON();
    if (request.action === 'write') state = { ...request.state, revision: state.revision + 1 };
    await route.fulfill({ json: state });
  });
  await page.goto('/playground.html');
  const kanji = page.locator('details[data-subject="kanji"]');
  await kanji.locator(':scope > summary').click();
  const grade = kanji.locator('details[data-grade="1"]');
  await grade.locator(':scope > summary').click();
  const reading = grade.locator('details[data-kanji-category="reading"]');
  await reading.locator(':scope > summary').click();
  page.once('dialog', (dialog) => dialog.accept());
  await reading.getByRole('button', { name: '削除', exact: true }).click();
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: 'フォルダを元に戻す' }).click();
  await expect(grade.locator('details[data-kanji-category="reading"]')).toBeVisible();
});

test('問題フォルダの教科名を漢字で表示する', async ({ page }) => {
  await page.goto('/playground.html');
  for (const [subject, label] of Object.entries({
    kokugo: '国語',
    kanji: '漢字',
    sansu: '算数',
    rika: '理科',
    shakai: '社会',
    seikatsu: '生活科',
    eigo: '英語',
  })) {
    await expect(page.locator(`details[data-subject="${subject}"] > summary`)).toContainText(label);
  }
});

test('親フォルダを閉じると子フォルダの開閉状態をリセットする', async ({ page }) => {
  await page.goto('/playground.html');
  const subject = page.locator('details[data-subject="kokugo"]');
  const grade = subject.locator('details[data-grade="2"]');
  const unit = grade.locator('button[data-unit="kokugo.g2.bun-no-kimari"]');
  await subject.locator(':scope > summary').click();
  await grade.locator(':scope > summary').click();
  await unit.click();
  await expect(page.locator('.pg-question-row')).toHaveCount(4);
  await grade.locator(':scope > summary').click();
  await expect(page.locator('.pg-question-row')).toHaveCount(0);
  await grade.locator(':scope > summary').click();
  await expect(unit).toHaveAttribute('aria-pressed', 'false');
  await unit.click();
  await subject.locator(':scope > summary').click();
  await subject.locator(':scope > summary').click();
  await expect(grade).not.toHaveAttribute('open', '');
  await expect(unit).toHaveAttribute('aria-pressed', 'false');
});

test('Playground の問題ツリー：狭い画面では表の上に並ぶ', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/playground.html');

  const tree = page.getByRole('region', { name: '問題フォルダ' });
  await page.locator('details.pg-filter-details > summary').click();
  await page.locator('#pg-f-text').fill('kokugo');
  const results = page.locator('.pg-results');
  await expect(tree).toBeVisible({ timeout: 20_000 });
  await expect(results).toBeVisible();

  // レビューの最小幅は320 CSS px。非オーバーレイのスクロールバーが使う幅も用意する。
  const scrollbar = await page.evaluate(() => innerWidth - document.documentElement.clientWidth);
  if (scrollbar) await page.setViewportSize({ width: 320 + scrollbar, height: 900 });
  await expect.poll(() => page.evaluate(() => document.documentElement.clientWidth)).toBe(320);
  const treeBox = await tree.boundingBox();
  const resultsBox = await results.boundingBox();
  expect(treeBox).not.toBeNull();
  expect(resultsBox).not.toBeNull();
  expect(resultsBox!.y).toBeGreaterThanOrEqual(treeBox!.y + treeBox!.height);
  await expectNoHorizontalScroll(page);
});

test('Playground はPCで一覧とレビューを2列に並べる', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 900 });
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0001');

  const list = page.locator('.pg-list');
  const review = page.locator('.pg-review');
  await expect(list).toBeVisible({ timeout: 20_000 });
  await expect(review).toBeVisible();
  const heading = await page.locator('.pg-question-heading').boundingBox();
  const play = await page.getByRole('button', { name: '再生', exact: true }).boundingBox();
  expect(heading).not.toBeNull();
  expect(play).not.toBeNull();
  expect(play!.x).toBeGreaterThanOrEqual(heading!.x + heading!.width);

  const listBox = await list.boundingBox();
  const reviewBox = await review.boundingBox();
  expect(listBox).not.toBeNull();
  expect(reviewBox).not.toBeNull();
  expect(reviewBox!.x).toBeGreaterThanOrEqual(listBox!.x + listBox!.width);
  expect(reviewBox!.width / listBox!.width).toBeCloseTo(1.8, 1);
  await page.locator('details[data-subject="sansu"] > summary').click();
  await expect(page.locator('details[data-subject="sansu"] details[data-grade="1"]')).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('Playground は中幅の4択プレビューをスクロールなしで表示する', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 900 });
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  await page.getByRole('button', { name: '再生', exact: true }).click();

  const choices = page.locator('.nq-q-choices');
  await expect(choices).toBeVisible({ timeout: 20_000 });
  const layout = await choices.evaluate((element) => {
    const stage = element.closest('.pg-stage')!.getBoundingClientRect();
    const options = [...element.querySelectorAll('.nq-choice')].map((option) =>
      option.getBoundingClientRect(),
    );
    return {
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      optionsInsideStage: options.every((option) => option.top >= stage.top && option.bottom <= stage.bottom),
    };
  });

  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.clientHeight);
  expect(layout.optionsInsideStage).toBe(true);
});

test('Playground は広い画面でプレビューを編集の上に表示し、基本情報を横に並べる', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0001');

  const list = page.locator('.pg-list');
  const editor = page.locator('.pg-editor');
  const preview = page.locator('.pg-preview');
  await expect(editor).toBeVisible({ timeout: 20_000 });
  await expect(preview).toBeVisible();

  await expect(list).toBeVisible();
  await expect(page.locator('.nq-q-choice')).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  // 読み込みで高さが変わるので、同じフレームの位置を比較する。
  const positions = await page.evaluate(() => {
    const list = document.querySelector('.pg-list')!.getBoundingClientRect();
    const editor = document.querySelector('.pg-editor')!.getBoundingClientRect();
    const preview = document.querySelector('.pg-preview')!.getBoundingClientRect();
    return {
      listRight: list.right,
      previewLeft: preview.left,
      previewBottom: preview.bottom,
      editorTop: editor.top,
    };
  });
  expect(positions.previewLeft).toBeGreaterThanOrEqual(positions.listRight);
  expect(positions.editorTop).toBeGreaterThanOrEqual(positions.previewBottom);
  const fields = await page
    .locator('.ed-metadata-row .ed-field')
    .evaluateAll((items) =>
      items.map((item) => ({ x: item.getBoundingClientRect().x, y: item.getBoundingClientRect().y })),
    );
  expect(fields).toHaveLength(4);
  expect(new Set(fields.map((field) => field.y)).size).toBe(1);
  expect(fields[3]!.x).toBeGreaterThan(fields[0]!.x);
  await expectNoHorizontalScroll(page);
});

test('Playground は旧 manifest でも問題表を全幅で表示する', async ({ page }) => {
  await page.route('**/content/manifest.json', async (route) => {
    const response = await route.fetch();
    const manifest = (await response.json()) as Record<string, unknown>;
    delete manifest.questionCatalog;
    await route.fulfill({ response, json: manifest });
  });
  await page.goto('/playground.html');

  const results = page.locator('.pg-results');
  await expect(results.locator('.pg-question-row').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('region', { name: '問題フォルダ' })).toHaveCount(0);
  const widths = await page.locator('.pg-browser').evaluate((browser) => ({
    browser: browser.getBoundingClientRect().width,
    results: browser.querySelector('.pg-results')!.getBoundingClientRect().width,
  }));
  expect(widths.results).toBe(widths.browser);
});

test('Playground：?q=<問題 id> で ひらくと その問題が出る', async ({ page }) => {
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  await expect(page.locator('.nq-q-choice')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.pg-question-row')).toHaveCount(0);
  await expect(page.getByLabel('問題 ID', { exact: true })).toHaveValue('eigo.g3.alphabet-small.0002');
});

test('狭いウィンドウでは一覧とレビューを縦に並べる', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/playground.html?q=sansu.g1.tokei.0002');
  await expect(page.locator('.nq-q-choice')).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const list = document.querySelector('.pg-list')!.getBoundingClientRect();
        const review = document.querySelector('.pg-review')!.getBoundingClientRect();
        return review.top >= list.bottom;
      }),
    )
    .toBe(true);
  const clock = page.locator('.nq-q-choice .nq-q-prompt-img');
  await expect(clock).toBeVisible();
  await expect.poll(() => clock.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expectNoHorizontalScroll(page);
});

test('Playground は選択肢を8個まで追加・保存でき、削除すると追加ボタンが戻る', async ({ page }) => {
  let savedCount = 0;
  await page.route('**/__nq/save-question', async (route) => {
    const body = route.request().postDataJSON();
    savedCount = body.question.payload.choices.length;
    await route.fulfill({
      json: { questions: body.expected.map((q: { id: string }) => (q.id === body.id ? body.question : q)) },
    });
  });
  await page.goto('/playground.html?q=sansu.g1.data.0001');
  const rows = page.locator('.ed-choice-row');
  await expect(rows).toHaveCount(3);
  const add = page.getByRole('button', { name: '➕ 選択肢を追加', exact: true });
  for (let count = 4; count <= 8; count += 1) {
    await add.click();
    await expect(rows).toHaveCount(count);
  }
  await expect(add).toHaveCount(0);
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('保存しました');
  expect(savedCount).toBe(8);
  await page.getByRole('button', { name: '選択肢 8を削除', exact: true }).click();
  await expect(rows).toHaveCount(7);
  await expect(add).toBeVisible();
  await add.click();
  await expect(rows).toHaveCount(8);
  await expect(add).toHaveCount(0);
});

test('Playground の単元名は問題数と削除ボタンに押されて1文字ずつ折り返さない', async ({ page }) => {
  await page.route('**/__nq/folder-state', (route) =>
    route.fulfill({
      json: { revision: 0, layout: { folders: [], assignments: {}, hidden: [] }, snapshots: [] },
    }),
  );
  await page.goto('/playground.html?q=sansu.g1.data.0001');
  await page.locator('details[data-subject="kokugo"] > summary').click();
  await page.locator('details[data-subject="kokugo"] details[data-grade="1"] > summary').click();
  const unit = page.locator('button[data-unit="kokugo.g1.bun-no-kimari"]');
  await expect(unit).toBeVisible();
  const row = unit.locator('../..');
  await expect(row.locator('.pg-folder-delete')).toBeVisible();
  await expect(row.locator('.pg-folder-delete')).toHaveText('❌');
  await expect(row.locator('.pg-folder-delete')).toHaveAccessibleName('文のきまり・書き方 削除');
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await row.evaluate((element) => {
      const button = element.querySelector('button[data-unit]')!;
      const label = button.querySelector('.pg-tree-label')!;
      const count = element.querySelector('.pg-tree-count')!.getBoundingClientRect();
      const remove = element.querySelector('.pg-folder-delete')!.getBoundingClientRect();
      const card = element.querySelector('.pg-unit-card')!.getBoundingClientRect();
      const box = label.getBoundingClientRect();
      const font = parseFloat(getComputedStyle(label).fontSize);
      return {
        countCenter: (count.top + count.bottom) / 2,
        deleteCenter: (remove.top + remove.bottom) / 2,
        titleCenter: (box.top + box.bottom) / 2,
        titleRight: box.right,
        countLeft: count.left,
        deleteRight: remove.right,
        cardRight: card.right,
        charactersPerLine: box.width / font,
        lines: box.height / parseFloat(getComputedStyle(label).lineHeight),
        countRight: count.right,
        deleteLeft: remove.left,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(Math.abs(layout.countCenter - layout.titleCenter)).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.deleteCenter - layout.titleCenter)).toBeLessThanOrEqual(1);
    expect(layout.titleRight).toBeLessThanOrEqual(layout.deleteLeft);
    expect(layout.countRight).toBeLessThanOrEqual(layout.cardRight);
    expect(layout.charactersPerLine).toBeGreaterThanOrEqual(5);
    expect(layout.lines, JSON.stringify({ width, layout })).toBeLessThanOrEqual(1.1);
    expect(layout.deleteRight).toBeLessThanOrEqual(layout.countLeft);
    expect(layout.overflow).toBeLessThanOrEqual(1);
  }
  await unit.click();
  await expect(row.locator('.pg-question-row').first()).toBeVisible();
});
