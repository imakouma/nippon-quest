import { writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('時計の図は問題枠の下側に大きく表示される', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/battle-question-audit.html?q=legacy.sansu.g3.math-3-5.55fdb3828b3b', {
    waitUntil: 'domcontentloaded',
  });
  const image = page.locator('.nq-input-illustration img');
  await expect(image).toBeVisible({ timeout: 30_000 });
  await expect(image).toHaveJSProperty('naturalWidth', 540);
  await expect(page.locator('#nq-question-prompt > p')).toHaveCSS('text-align', 'center');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const size = await image.evaluate((element) => {
    const panel = element.closest('#nq-question-prompt')!;
    const paragraph = panel.querySelector('p')!;
    const imageBounds = element.getBoundingClientRect();
    const promptBounds = paragraph.getBoundingClientRect();
    const panelBounds = panel.getBoundingClientRect();
    return {
      heightShare: imageBounds.height / panelBounds.height,
      overlaps: promptBounds.bottom > imageBounds.top + 1,
      centerOffset: Math.abs(
        promptBounds.top + promptBounds.height / 2 - (panelBounds.top + imageBounds.top) / 2,
      ),
    };
  });
  expect(size.heightShare).toBeGreaterThan(0.6);
  expect(size.overlaps).toBe(false);
  expect(size.centerOffset).toBeLessThan(1);
});

test('画像のない問題文は横画面の左枠の中央に収まる', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/battle-question-audit.html?q=kokugo.g1.bun-no-kimari.0001', {
    waitUntil: 'domcontentloaded',
  });
  const prompt = page.locator('#nq-question-prompt > p');
  await expect(prompt).toBeVisible({ timeout: 30_000 });
  await expect(prompt).toHaveCSS('text-align', 'center');
  const centerOffset = await prompt.evaluate((text) => {
    const bounds = text.getBoundingClientRect();
    const panel = text.parentElement!.getBoundingClientRect();
    return Math.abs(bounds.top + bounds.height / 2 - (panel.top + panel.height / 2));
  });
  expect(centerOffset).toBeLessThan(1);
});

test('図付き選択問題の左枠は問題文と図に3対7で高さを配分する', async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1024, height: 750 });
  await page.goto('/battle-question-audit.html?q=legacy.rika.g4.cur-1504-02.3133ae0d9f80', {
    waitUntil: 'domcontentloaded',
  });
  const prompt = page.locator('#nq-question-prompt');
  await expect(prompt.locator('img')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const layout = await prompt.evaluate((element) => {
    const [textRow, imageRow] = getComputedStyle(element).gridTemplateRows.split(' ').map(parseFloat);
    const text = element.querySelector('p')!;
    const image = element.querySelector('img')!;
    return {
      textShare: textRow! / (textRow! + imageRow!),
      overlaps: text.getBoundingClientRect().bottom > image.getBoundingClientRect().top + 1,
      imageHeight: image.offsetHeight,
      imageRow,
    };
  });
  expect(layout.textShare).toBeCloseTo(0.3, 2);
  expect(layout.overlaps).toBe(false);
  expect(layout.imageHeight).toBeCloseTo(layout.imageRow!, 0);
  const frame = page.locator('.nq-bq');
  await frame.screenshot({ path: info.outputPath('illustrated-question.png'), animations: 'disabled' });
  await expect(frame).not.toHaveCSS('border-radius', '0px');
  await expect(frame.locator('.nq-choice').first()).not.toHaveCSS('border-radius', '0px');
});

test('バナナの順番問題は画像の上で読みやすい2行に収まる', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/battle-question-audit.html?q=legacy.sansu.g1.math-1-1.35ffbbb8abf8', {
    waitUntil: 'domcontentloaded',
  });
  const prompt = page.locator('#nq-question-prompt p');
  await expect(prompt).toContainText('ばなな', { timeout: 30_000 });
  expect((await prompt.innerText()).trim().split('\n')).toEqual([
    'ばなな は、ひだりから',
    'なんばんめ でしょう。',
  ]);
  await expect(page.locator('.nq-q-prompt-img')).toHaveJSProperty('complete', true);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const layout = await prompt.evaluate((paragraph) => {
    const range = document.createRange();
    range.selectNodeContents(paragraph.querySelector('span')!);
    const lines = new Set(Array.from(range.getClientRects(), (rect) => rect.top));
    const image = paragraph.parentElement!.querySelector('img')!;
    return {
      lines: lines.size,
      overlapsImage: paragraph.getBoundingClientRect().bottom > image.getBoundingClientRect().top,
    };
  });
  expect(layout).toEqual({ lines: 2, overlapsImage: false });
});

test('長い選択肢の文字は番号と重ならず、枠からはみ出さない', async ({ page }) => {
  await page.goto('/battle-question-audit.html?q=legacy.rika.g5.sci-5-5.abadeb364b15');
  const choices = page.locator('.nq-q-choice .nq-choice');
  await expect(choices.first()).toBeVisible({ timeout: 20_000 });
  for (const choice of await choices.all()) {
    const content = choice.locator('.nq-choice-content');
    await expect(content).toBeVisible();
    const bounds = await choice.evaluate((button) => {
      const box = button.getBoundingClientRect();
      const key = button.querySelector('.nq-choice-key')!.getBoundingClientRect();
      const text = button.querySelector('.nq-choice-content')!.getBoundingClientRect();
      return {
        box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
        key: { right: key.right },
        text: { left: text.left, right: text.right, top: text.top, bottom: text.bottom },
        scroll: button.scrollWidth,
        width: button.clientWidth,
      };
    });
    expect(bounds.text.left).toBeGreaterThanOrEqual(bounds.key.right);
    expect(bounds.text.right).toBeLessThanOrEqual(bounds.box.right);
    expect(bounds.text.top).toBeGreaterThanOrEqual(bounds.box.top);
    expect(bounds.text.bottom).toBeLessThanOrEqual(bounds.box.bottom);
    expect(bounds.scroll).toBeLessThanOrEqual(bounds.width + 1);
  }
});

test('狭い問題枠でも4つの選択肢がスクロールなしで見える', async ({ page }) => {
  await page.goto('/battle-question-audit.html?q=legacy.rika.g3.cur-1503-01.15a88fa0a6e1');
  const choices = page.locator('.nq-q-choice .nq-choice');
  await expect(choices).toHaveCount(4, { timeout: 20_000 });
  for (const [width, height] of [
    [960, 540],
    [720, 405],
  ] as const) {
    await page.locator('.nq-audit-stage').evaluate(
      (stage, size) => {
        (stage as HTMLElement).style.width = `${size.width}px`;
        (stage as HTMLElement).style.height = `${size.height}px`;
      },
      { width, height },
    );
    const visible = await page.locator('.nq-q-choice').evaluate((root) => {
      const frame = root.getBoundingClientRect();
      const options = [...root.querySelectorAll('.nq-choice')];
      return (
        options.every((option) => {
          const box = option.getBoundingClientRect();
          return (
            box.top >= frame.top &&
            box.bottom <= frame.bottom &&
            box.left >= frame.left &&
            box.right <= frame.right
          );
        }) &&
        root.scrollHeight <= root.clientHeight &&
        root.querySelector('.nq-q-choices')!.scrollHeight <= root.querySelector('.nq-q-choices')!.clientHeight
      );
    });
    expect(visible, `${width}×${height} の問題枠`).toBe(true);
  }
});

test('図付き文章題は入力テンプレートに問題文を二重に表示しない', async ({ page }) => {
  await page.goto('/battle-question-audit.html?q=legacy.sansu.g1.math-1-9.3e2f1449e1d8');
  await expect(page.locator('.nq-q-input')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.nq-q-input .nq-q-prompt')).toHaveCount(1);
  await expect(page.locator('.nq-input-illustration img')).toBeVisible();
  await expect(page.locator('.nq-input-template')).not.toContainText('パン');
  await expect(page.locator('.nq-q-input .nq-input-suffix')).toHaveText('こ');
  await expect(page.locator('.nq-input-template')).toHaveText('');
  await expect(page.locator('.nq-q-input input')).toHaveAttribute('aria-describedby', 'nq-question-prompt');
  await expect(page.locator('[data-audit-status="complete"]')).toBeVisible();
  await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
});

test('画像英単語問題はバトル問題枠に収まる', async ({ page }, info) => {
  await page.goto('/battle-question-audit.html?q=sample.picture-word.0001');
  await expect(page.locator('.nq-q-pw')).toBeVisible({ timeout: 20_000 });
  const picture = page.locator('.nq-q-pw img').first();
  await expect(picture).toHaveCSS('image-rendering', 'auto');
  await picture.evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: info.outputPath('picture-word.png') });
  await expect(page.locator('[data-audit-status="complete"]')).toBeVisible();
  await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
});

test('全件監査は教科を絞り込める', async ({ page }) => {
  await page.goto('/battle-question-audit.html?subject=rika&q=sample.picture-word.0001');
  await expect(page.locator('[data-audit-status]')).toHaveAttribute('data-audit-status', 'failed', {
    timeout: 20_000,
  });
  await expect(page.locator('.nq-audit-failures')).toContainText('問題IDが見つかりません');
});

test('理科の長文記入問題は答え欄が読みやすい大きさで並ぶ', async ({ page }) => {
  for (const [id, inputs] of [
    ['legacy.rika.g5.sci-5-10.450bc1320191', 2],
    ['legacy.rika.g6.sci-6-8.978e2e27fb66', 4],
    ['legacy.rika.g6.sci-6-8.d3947df3e5e0', 5],
  ] as const) {
    await page.goto(`/battle-question-audit.html?q=${id}`);
    await expect(page.locator('.nq-input-template input')).toHaveCount(inputs);
    await expect(page.locator('[data-audit-status="complete"]')).toBeVisible({ timeout: 20_000 });
    const scale = Number(await page.locator('.nq-question-viewport').getAttribute('data-scale'));
    expect(scale, id).toBeGreaterThanOrEqual(0.69);
  }
});

test('長い選択肢と縦並びカードも全体を縮小して問題枠内に収める', async ({ page }) => {
  const questionIds = [
    'kokugo.g2.observation-writing.0003',
    'kokugo.g2.reading-sequence.0002',
    'kokugo.g2.speaking-listening.0005',
    'legacy.rika.g5.sci-5-5.abadeb364b15',
    'legacy.rika.g6.sci-6-5.efb8a53ef841',
    'legacy.rika.g6.sci-6-9.ab5f3a055d8d',
    'seikatsu.g1.next-grade.0005',
  ];
  for (const questionId of questionIds) {
    await page.goto(`/battle-question-audit.html?q=${questionId}`);
    await expect(page.locator('.nq-q')).toHaveCSS('overflow-y', 'visible');
    await expect(page.locator('[data-audit-status="complete"]')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
  }
});

test('全問題をバトル問題枠で描画してレイアウトを検査する', async ({ page }, testInfo) => {
  test.setTimeout(600_000);
  await page.goto('/battle-question-audit.html?matrix');
  const audit = page.locator('[data-audit-status]');
  await expect(audit).toHaveAttribute('data-audit-status', /^(?:complete|failed)$/, { timeout: 580_000 });
  const report = (await page.locator('#question-layout-report').textContent())!;
  await writeFile(testInfo.outputPath('question-layout-report.json'), report);
  await testInfo.attach('all-question-layout-report', { body: report, contentType: 'application/json' });
  await expect(audit).toHaveAttribute('data-audit-status', 'complete');
  await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
});

test('理科689問とサンプル2問の図と文章がスマホを含む4サイズに収まる', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  await page.goto('/battle-question-audit.html?subject=rika&matrix');
  const audit = page.locator('[data-audit-status]');
  await expect(audit).toHaveAttribute('data-audit-status', /^(?:complete|failed)$/, { timeout: 220_000 });
  const report = (await page.locator('#question-layout-report').textContent())!;
  await testInfo.attach('science-question-layout', { body: report, contentType: 'application/json' });
  expect(JSON.parse(report).progress.total).toBe(691);
  await expect(audit).toHaveAttribute('data-audit-status', 'complete');
  await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
});

test('書き取り教材の読み込みを待ってからレイアウトを監査する', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/grade-2-strokes*', async (route) => {
    if (route.request().resourceType() === 'fetch') await gate;
    await route.continue();
  });
  try {
    await page.goto('/battle-question-audit.html?q=kokugo.g2.kanji-writing.0001', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByRole('status')).toBeVisible();
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await expect(page.locator('[data-audit-status]')).toHaveAttribute('data-audit-status', 'loading');
  } finally {
    release();
  }
  await expect(page.locator('.nq-q')).toBeVisible();
  await expect(page.locator('[data-audit-status]')).toHaveAttribute('data-audit-status', 'complete');
  await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
});

test('社会の全469問とサンプルがスマホを含む4サイズに収まる', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  await page.goto('/battle-question-audit.html?subject=shakai&matrix');
  const audit = page.locator('[data-audit-status]');
  await expect(audit).toHaveAttribute('data-audit-status', /^(?:complete|failed)$/, { timeout: 220_000 });
  const report = (await page.locator('#question-layout-report').textContent())!;
  await testInfo.attach('social-studies-question-layout', { body: report, contentType: 'application/json' });
  expect(JSON.parse(report).progress.total).toBeGreaterThanOrEqual(469);
  await expect(audit).toHaveAttribute('data-audit-status', 'complete');
  await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
});

test('国語で更新した図付き問題がスマホを含む4サイズに収まる', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  const rows = ['g1-g2', 'g3-g6'].flatMap(
    (grades) =>
      JSON.parse(readFileSync(`scripts/data/kokugo-${grades}-visual-review.json`, 'utf8')) as {
        id: string;
        decision: string;
      }[],
  );
  const reports: unknown[] = [];
  for (const { id } of rows.filter((row) => row.decision === 'illustrated')) {
    await page.goto(`/battle-question-audit.html?q=${id}&matrix`);
    const audit = page.locator('[data-audit-status]');
    await expect(audit).toHaveAttribute('data-audit-status', /^(?:complete|failed)$/);
    const report = JSON.parse((await page.locator('#question-layout-report').textContent())!);
    expect(report.progress.total, id).toBe(1);
    if ((await audit.getAttribute('data-audit-status')) !== 'complete') reports.push(report);
  }
  await testInfo.attach('japanese-question-layout', {
    body: JSON.stringify(reports, null, 2),
    contentType: 'application/json',
  });
  expect(reports).toEqual([]);
});

test('教材画像の再試行が完了するまで問題のタイマーを開始しない', async ({ page }) => {
  test.setTimeout(90_000);
  let allowRetry!: () => void;
  const retryReady = new Promise<void>((resolve) => {
    allowRetry = resolve;
  });
  let retryStarted = false;
  await page.route(/\/assets\/questions\/.*\.(svg|png|webp)(\?|$)/, async (route) => {
    if (!new URL(route.request().url()).searchParams.has('nq-image-retry')) {
      await route.fulfill({ status: 503, body: '' });
      return;
    }
    retryStarted = true;
    await retryReady;
    await route.continue();
  });
  await page.goto('/battle-question-audit.html?q=legacy.sansu.g1.math-1-9.3e2f1449e1d8', {
    waitUntil: 'domcontentloaded',
  });
  try {
    await expect.poll(() => retryStarted, { timeout: 45_000 }).toBe(true);
    await expect(page.getByRole('status')).toContainText('えを よみこんでいます');
    await expect(page.getByRole('progressbar')).toHaveCount(0);
    // ヘッダーの転送待ち（1秒）より画像準備が長引いても、準備中の表示は検査しない。
    await page.waitForTimeout(1_200);
    await expect(page.locator('[data-audit-status]')).toHaveAttribute('data-audit-status', 'loading');
  } finally {
    allowRetry();
  }
  await expect(page.locator('.nq-bq-head').getByRole('progressbar')).toBeVisible();
  await expect(page.locator('[data-audit-status]')).toHaveAttribute('data-audit-status', 'complete');
  await expect
    .poll(() =>
      page
        .locator('.nq-input-illustration img')
        .evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
});
