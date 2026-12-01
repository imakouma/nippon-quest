import { expect, test } from '@playwright/test';
import { completeNewGameSetup, seedFirstSaveSlot } from './newGame';
import { createNewGame } from '../../src/core/state/newGame';
import questions from '../../content/subject-roadmap-questions.json' with { type: 'json' };

test('横画面の国語の技マップが自分の進捗を表示し、必要な単元に戻れる', async ({ page }, info) => {
  test.setTimeout(150_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  // Prepare the slot on the game's origin before the first boot. The helper reloads into the real title.
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const unit = 'kokugo.g1.hiragana';
  const ids = questions[unit];
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  const prerequisite = 'kokugo.g1.kotoba-asobi';
  for (const id of questions[prerequisite]) state.progress.counters['kokugo-perfect:' + id] = 1;
  state.learning.mastery[prerequisite] = {
    value: 1,
    n: questions[prerequisite].length,
    lastAt: state.updatedAt,
  };
  state.progress.counters['kokugo-perfect:' + ids[0]!] = 1;
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  await page
    .locator('.nq-menu-home')
    .getByRole('button', { name: /がくしゅう/ })
    .tap();
  await page.locator('.nq-roadmap-subject[data-subject="kokugo"]').tap();
  await page.locator('.nq-roadmap-atlas-open').tap();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await atlas.locator('.sa-focus').tap();
  await expect(atlas.locator('aside .skill-ability')).toContainText('バトルでの効果');
  await page.screenshot({ path: info.outputPath('kokugo-skill-effect-landscape.png') });
  await atlas.locator('#units').tap();
  const hiragana = atlas.locator(`.ua-unit[data-unit="${unit}"]`);
  await expect(hiragana).toContainText(`1 / ${ids.length}`);
  await hiragana.tap();
  await expect(atlas.getByRole('button', { name: /満点にした例/ })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('kokugo-roadmap-landscape.png') });
  await atlas.getByRole('button', { name: 'この単元へ' }).tap();
  await expect(page.locator('.nq-roadmap-selection-name')).toContainText('ひらがな');
});

test('技のバトル効果を習得前とレベルアップ後で見分け、必要な単元に移れる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.goto('/learning-atlas/math-atlas.html?skill=sk-tashizan-giri');
  const panel = page.locator('aside');
  const ability = panel.locator('.skill-ability');
  const currentLevel = panel.locator('.skill-heading .skill-current-level');
  await expect(panel.getByRole('heading', { name: 'たしざんぎり' })).toBeVisible();
  await expect(currentLevel).toHaveText('いまの Lv.1');
  await expect(ability).toContainText(/いりょく\s*31/);
  await expect(ability).toContainText(/めいちゅう\s*88%/);
  await expect(ability.locator('.ability-effect')).toContainText(/ミズ.*ヒノ.*2倍/);
  await expect(ability).toContainText('算数のゲージをためる');
  const fitsPanel = () =>
    ability.evaluate((box) => {
      const aside = box.closest('aside')!;
      const limit = aside.getBoundingClientRect();
      const content = box.getBoundingClientRect();
      return (
        content.top >= limit.top - 1 &&
        content.bottom <= limit.bottom + 1 &&
        aside.scrollWidth <= aside.clientWidth + 1
      );
    });
  expect(await fitsPanel()).toBe(true);

  await panel.getByRole('button', { name: 'Lv.1', exact: true }).tap();
  await expect(panel.locator('.stage-detail')).toContainText('10までのかず');
  await panel.getByRole('button', { name: 'Lv.2', exact: true }).tap();
  await expect(ability.locator('.ability-heading small')).toHaveText('Lv.2 のとき');
  await expect(currentLevel).toHaveText('いまの Lv.1');
  await panel.locator('.growth-unit[data-unit="sansu.g1.tashizan"]').tap();
  await panel.getByRole('button', { name: '最後の1問を満点にした例' }).tap();
  await page.locator('#skills').tap();
  await page.locator('[data-skill-id="sk-tashizan-giri"]').tap();
  await expect(currentLevel).toHaveText('いまの Lv.2');
  await expect(ability).toContainText(/いりょく\s*34/);
  await expect(ability).toContainText(/めいちゅう\s*92%/);
  await page.screenshot({ path: info.outputPath('learned-skill-effect.png') });

  await page.goto('/learning-atlas/math-atlas.html');
  await page.getByRole('combobox', { name: '技の学年' }).selectOption('1');
  await page.locator('[data-skill-id="sk-math-1-08"]').tap();
  await expect(panel.getByRole('heading', { name: 'プラスマイナスダンス' })).toBeVisible();
  await expect(currentLevel).toHaveCount(0);
  await expect(ability).toContainText(/おぼえたとき\s*Lv\.1/);
  await expect(ability).toContainText(/いりょく\s*27/);
  await expect(ability).toContainText(/めいちゅう\s*88%/);
  await expect(ability).toContainText('算数のゲージを50つかう');
  expect(await fitsPanel()).toBe(true);
  await page.screenshot({ path: info.outputPath('unlearned-skill-effect.png') });
  await panel.locator('.requirement-left').first().tap();
  await expect(page.locator('#units')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ua-needed.ua-selected')).toBeVisible();
});

test('かけざんハンマーの全レベルを試し見し、筆算クリアで同じ技が育つ', async ({ page }, info) => {
  test.setTimeout(90_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  const atlasPath = '/learning-atlas/math-atlas.html';
  const panel = page.locator('aside');
  const levels = panel.locator('.level-choices');
  const ability = panel.locator('.skill-ability');
  const currentLevel = panel.locator('.skill-heading .skill-current-level');
  const hammer = page.locator('.sa-skill').filter({ hasText: 'かけざんハンマー' });
  const close = panel.getByRole('button', { name: '詳細を閉じる' });

  async function expectStats(level: number, power: number, accuracy: number) {
    await expect(levels.getByRole('button', { name: 'Lv.' + level, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(ability.locator('.ability-stats dd')).toHaveText([String(power), accuracy + '%']);
  }

  await page.goto(atlasPath);
  await page.getByRole('button', { name: '全体', exact: true }).tap();
  await expect(hammer).toHaveCount(1);
  await expect(hammer).toHaveAttribute('data-skill-id', 'sk-math-3-03');
  await expect(page.locator('[data-skill-id="sk-math-4-multiply"]')).toHaveCount(0);
  await page.getByRole('combobox', { name: '技の学年' }).selectOption('3');
  await expect(hammer).toHaveCount(1);
  await page.getByRole('combobox', { name: '技の学年' }).selectOption('4');
  await expect(hammer).toHaveAttribute('data-skill-id', 'sk-math-3-03');
  await hammer.tap();
  await expect(panel.getByRole('heading', { name: 'かけざんハンマー', exact: true })).toBeVisible();
  await expect(panel.locator('.top')).toContainText('これからおぼえる技');
  await expectStats(1, 120, 88);
  await expect(panel.locator('.growth-unit')).toHaveCount(1);
  await expect(panel.locator('.growth-unit')).toContainText('かけ算のおさらい');
  for (const [level, power, accuracy, unit] of [
    [2, 140, 92, 'かけ算の筆算（×１けた）'],
    [3, 160, 96, '×２けたの筆算'],
    [4, 180, 100, '計算のきまり'],
    [5, 200, 100, '小数×整数'],
    [6, 220, 100, '小数×小数'],
  ] as const) {
    await levels.getByRole('button', { name: 'Lv.' + level, exact: true }).tap();
    await expectStats(level, power, accuracy);
    await expect(panel.locator('.stage-detail h3')).toContainText('Lv.' + level);
    await expect(panel.locator('.growth-unit')).toHaveCount(1);
    await expect(panel.locator('.growth-unit')).toContainText(unit);
  }
  await expect(currentLevel).toHaveCount(0);
  const clippedLabels = await levels.getByRole('button').evaluateAll((buttons) =>
    buttons
      .filter((button) => {
        const box = button.getBoundingClientRect();
        const panel = button.closest('aside')!.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(button);
        const label = text.getBoundingClientRect();
        return (
          box.left < panel.left - 1 ||
          box.right > panel.right + 1 ||
          label.left < box.left - 1 ||
          label.right > box.right + 1 ||
          label.top < box.top - 1 ||
          label.bottom > box.bottom + 1
        );
      })
      .map((button) => button.textContent),
  );
  expect(clippedLabels).toEqual([]);
  await expect(hammer).toHaveAttribute('data-owned', 'false');
  await page.screenshot({ path: info.outputPath('hammer-preview-lv6-landscape.png') });
  await close.tap();
  await hammer.tap();
  await expectStats(1, 120, 88);

  await page.goto(atlasPath + '?skill=sk-math-3-03');
  await expect(hammer).toHaveAttribute('data-level', '1');
  await expectStats(1, 120, 88);
  await levels.getByRole('button', { name: 'Lv.2', exact: true }).tap();
  await expectStats(2, 140, 92);
  await expect(hammer).toHaveAttribute('data-level', '1');
  await panel.getByRole('button', { name: /かけ算の筆算（×１けた）/ }).tap();
  await panel.getByRole('button', { name: '最後の1問を満点にした例' }).tap();
  await expect(panel.locator('.reward').filter({ hasText: 'かけざんハンマー' })).toHaveText([
    'かけざんハンマーが Lv.2 にアップ！',
  ]);
  await page.locator('#skills').tap();
  await hammer.tap();
  await expect(hammer).toHaveAttribute('data-level', '2');
  await expectStats(2, 140, 92);
  await expect(currentLevel).toHaveText('いまの Lv.2');
  await page.screenshot({ path: info.outputPath('hammer-learned-lv2-landscape.png') });

  await close.tap();
  await page.getByRole('combobox', { name: '技の学年' }).selectOption('1');
  await page.locator('[data-skill-id="sk-tashizan-giri"]').tap();
  await expect(panel.locator('.level-box')).toContainText('最高レベル');
  await levels.getByRole('button', { name: 'Lv.1', exact: true }).tap();
  await expect(ability.locator('.ability-heading small')).toHaveText('Lv.1 のとき');
  await expect(currentLevel).toHaveText('いまの Lv.4');
  await panel.locator('.growth-unit').last().scrollIntoViewIfNeeded();
  expect(
    await currentLevel.evaluate((badge) => {
      const aside = badge.closest('aside')!;
      const rect = badge.getBoundingClientRect();
      const bounds = aside.getBoundingClientRect();
      return aside.scrollTop > 0 && rect.top >= bounds.top && rect.bottom <= bounds.bottom;
    }),
  ).toBe(true);
});

test('統合した算数技を旧リンクと両学年から選び、単元と該当レベルを往復できる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  const panel = page.locator('aside');
  const grades = page.getByRole('combobox', { name: '技の学年' });
  const stages = panel.locator('.level-choices');
  const close = panel.getByRole('button', { name: '詳細を閉じる' });

  for (const [name, retired, current, lower, upper, unit] of [
    ['ぶんすうカット', 'sk-math-3-08', 'sk-math-2-06', '2', '3', '分数'],
    ['そろばんはじき', 'sk-math-4-abacus', 'sk-math-3-04', '3', '4', 'そろばん'],
    ['ひょうとグラフ', 'sk-math-4-07', 'sk-math-3-12', '3', '4', '表とぼうグラフ'],
  ] as const) {
    await page.goto('/learning-atlas/math-atlas.html?history=' + retired);
    const heading = panel.getByRole('heading', { name, exact: true });
    await expect(heading).toBeVisible();
    await expect(stages.getByRole('button', { name: 'Lv.2', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await close.tap();
    await page.getByRole('button', { name: '全体', exact: true }).tap();
    const card = page.locator('.sa-skill').filter({ hasText: name });
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute('data-skill-id', current);
    for (const grade of [lower, upper]) {
      await grades.selectOption(grade);
      await expect(card).toHaveAttribute('data-skill-id', current);
    }
    await card.tap();
    await expect(heading).toBeVisible();
    await stages.getByRole('button', { name: 'Lv.2', exact: true }).tap();
    const requirement = panel.locator('.growth-unit');
    await expect(requirement).toHaveCount(1);
    await expect(requirement).toContainText(unit);
    await requirement.tap();
    await expect(page.locator('#units')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.ua-met.ua-selected')).toContainText(unit);
    await panel.getByRole('button', { name: new RegExp(name + '.*Lv\\.2') }).tap();
    await expect(heading).toBeVisible();
    await expect(grades).toHaveValue(upper);
    await expect(stages.getByRole('button', { name: 'Lv.2', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await stages.getByRole('button', { name: 'Lv.1', exact: true }).tap();
    await requirement.tap();
    await panel.getByRole('button', { name, exact: true }).tap();
    await expect(heading).toBeVisible();
    await expect(stages.getByRole('button', { name: 'Lv.1', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(card).toHaveAttribute('data-level', '2');
    if (name === 'そろばんはじき') {
      await expect(panel.locator('.ability-gauge')).toHaveText('算数のゲージを50つかう');
      await page.screenshot({ path: info.outputPath('abacus-growth-level-landscape.png') });
    }
  }
});

test('スマホのタイトルでセーブ枠をタップして戻れる', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto('/');
  const start = page.locator('.nq-title-opt').first();
  await expect(start).toBeEnabled({ timeout: 60_000 });
  await expect(page.locator('#nq-orientation-notice')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('title-portrait.png') });
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  await start.tap();
  const slots = page.locator('.nq-save-slots');
  await expect(slots).toBeVisible();
  await expect(slots.locator('button')).toHaveCount(4);
  await page.screenshot({ path: testInfo.outputPath('title-landscape.png') });
  await slots.getByRole('button', { name: 'もどる' }).tap();
  await expect(start).toBeVisible();
});

test('スマホの戦闘画面でメッセージと技をタップできる', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=8');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').tap();
  const skill = page.locator('.nq-cmd[data-cmd="skill"]');
  await expect(skill).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: testInfo.outputPath('battle-landscape.png') });
  await skill.tap();
  await expect(page.locator('[data-skill]:not(.nq-opt-off)').first()).toBeVisible();
});

test('スマホのフィールドでメニューをタップして開ける', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/');
  const start = page.locator('.nq-title-opt').first();
  await expect(start).toBeEnabled({ timeout: 60_000 });
  await start.tap();
  await page.locator('.nq-save-slots > div > button').first().tap();
  await completeNewGameSetup(page);
  const menu = page.getByRole('button', { name: 'メニュー', exact: true });
  await expect(menu).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('field-landscape.png') });
  await menu.tap();
  const dialog = page.getByRole('dialog', { name: 'メニュー' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'ずかん', exact: true }).tap();
  const regions = dialog.getByRole('combobox', { name: /ずかん/ });
  const category = dialog.getByRole('button', { name: 'マナビモノ' });
  const [regionBox, categoryBox] = await Promise.all([regions.boundingBox(), category.boundingBox()]);
  expect(regionBox!.x).toBeGreaterThan(categoryBox!.x);
  expect(regionBox!.y).toBeCloseTo(categoryBox!.y, 0);
  expect(regionBox!.height).toBeCloseTo(categoryBox!.height, 0);
  await regions.tap();
  await regions.selectOption('');
  await expect(dialog.locator('.nq-dex-card-number').nth(9)).toHaveText('No.010');
  await page.screenshot({ path: testInfo.outputPath('dex-all-regions-landscape.png') });
});

test('新規青森の紙芝居をタップで送り、リンゴロン戦で技を選べる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('combobox', { name: /がくねん/ }).selectOption('1');

  const start = page.getByRole('button', { name: 'はじめる' });
  await start.tap();
  const opening = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  const art = opening.locator('.nq-cutscene-illustration');
  await expect(art).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await opening.getByRole('button', { name: 'オート ON' }).tap();
  await opening.getByRole('button', { name: 'つぎの せりふへ' }).tap();
  await page.screenshot({ path: info.outputPath('aomori-opening-landscape.png') });
  await opening.getByRole('button', { name: 'スキップ' }).tap();
  await page.getByRole('textbox', { name: 'なまえ' }).fill('ハル');
  await page.getByRole('button', { name: 'これで けってい' }).tap();
  await opening.getByRole('button', { name: 'スキップ' }).tap();
  const guidance = page.getByRole('dialog', { name: 'かいわ' });
  await expect(guidance).toBeVisible();
  for (let step = 0; step < 8 && (await guidance.isVisible()); step += 1) await guidance.tap();
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true');
  await page.keyboard.down('ArrowRight');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('.nq-box-text')).toContainText('リンゴロン');
  await page.locator('.nq-box').tap();
  await page.locator('.nq-cmd[data-cmd="skill"]').tap();
  await expect(page.locator('[data-skill]:not(.nq-opt-off)').first()).toBeVisible();
  await page.screenshot({ path: info.outputPath('aomori-first-battle-landscape.png') });
});
