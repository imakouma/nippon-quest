import { expect, test, type Page } from '@playwright/test';
import type { ActionResult, BattleState } from '../../src/core/battle/types';
import type { QuestionQuery } from '../../src/questions/contracts';
import type { QuestionBank } from '../../src/questions/engine';
import type { ContentIndex } from '../../src/core/content/loader';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { seedFirstSaveSlot } from './newGame';
import { verifySceneRecovery } from './sceneRecovery';
import { createNewGame } from '../../src/core/state/newGame';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import questions from '../../content/subject-roadmap-questions.json' with { type: 'json' };

test('セーブ再開時のシーン先読みが一度失敗しても選択した枠にタップで戻れる', async ({ page }) => {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await verifySceneRecovery(page, true);
});

test('タイトル曲の通信中もスロットを開け、タップした曲だけが再生される', async ({ page, browserName }) => {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (this.loop) Reflect.set(window, '__musicSource', this);
    };
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  const tracks: string[] = [];
  await page.route('**/audio/bgm/**', async (route) => {
    tracks.push(route.request().url());
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const start = page.getByRole('menuitem', { name: 'はじめから' });
    await expect(start).toBeEnabled();
    expect(tracks).toEqual([]);
    await start.tap();
    await expect(page.locator('.nq-save-slots')).toBeVisible();
    await expect.poll(() => tracks.length).toBeGreaterThan(0);
    expect(tracks.every((url) => url.endsWith('/title-theme.mp3'))).toBe(true);
  } finally {
    release();
  }
  if (browserName === 'webkit') {
    await expect
      .poll(() => page.evaluate(() => Reflect.get(window, '__musicSource')?.context.state))
      .toBe('running');
  }
});

test('現行セーブは移行用の教材を待たずにタップでき、選んだ場所から再開する', async ({ page }, info) => {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  const state = createNewGame({ name: 'あおい', grade: 1 });
  state.settings.movementControl = 'dpad';
  state.progress.fieldSnapshot.facing = 'up';
  state.progress.currentMap = 'aomori-town';
  state.progress.position = { x: 13 * 16, y: 20 * 16 };
  Object.assign(state.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.town.aomori': 1,
    'visit:aomori-town': 1,
  });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/(?:migrations(?:-[^/]+\.js|\.ts)|content-bundle\.json)(?:\?.*)?$/, async (route) => {
    await gate;
    await route.continue();
  });
  let preparingView = false;
  const requestedData: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (/\/aomori3d(?:-[^/]+\.js|\.ts)$/.test(path)) preparingView = true;
    if (!['fetch', 'xhr'].includes(request.resourceType())) return;
    if (/questions-g\d-bundle\.json$|\/maps\//.test(path)) requestedData.push(path);
  });
  const slot = page.getByRole('button', { name: /スロット 1.*あおい/ });
  try {
    await seedFirstSaveSlot(page, state);
    const resume = page.getByRole('menuitem', { name: 'つづきから' });
    await expect(resume).toBeEnabled();
    await expect(page.locator('.nq-title-menu')).toHaveCSS('opacity', '1');
    expect(preparingView).toBe(false);
    await resume.tap();
    await expect(slot).toBeEnabled();
    // 移行を待たずに描画コードを準備し、学年・行き先別の取得は選択まで待つ。
    await expect.poll(() => preparingView).toBe(true);
    expect(requestedData).toEqual([]);
    await page.screenshot({ path: info.outputPath('continue-before-content.png') });
    await slot.tap();
  } finally {
    release();
  }
  const field = page.locator('canvas[data-player-tile]');
  await expect(field).toHaveAttribute('data-player-tile', '13,20');
  await expect(field).toHaveAttribute('data-input-ready', 'true');
  // 地名表示が消えるのを待ってしまうと、再開直後にハルが隠れる不具合を見逃す。
  expect(await page.locator('.nq-atitle').isVisible()).toBe(false);
  await page.locator('.nq-direction-pad-up').tap();
  await expect(field).toHaveAttribute('data-player-tile', '13,19');
  await expect(page.locator('#aomori-town-3d')).toHaveAttribute('data-field-tile', '13,19');
  await page.screenshot({ path: info.outputPath('continue-first-step.png') });
});

for (const [id, title, x, y, exitY] of [
  ['aomori', '青森とりんごの町', 61, 69, 39],
  ['iwate', '岩手と盛岡市の町', 20, 39, 39],
] as const) {
  test(title + 'を往復し、切替直後の最初のタップで歩ける', async ({ page }, info) => {
    test.setTimeout(120_000);
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: size.height, height: size.width });
    const state = createNewGame({ name: 'あおい', grade: 1 });
    state.settings.movementControl = 'dpad';
    state.progress.currentArea = id;
    state.progress.currentMap = id + '-field';
    if (id === 'iwate') {
      state.progress.areaSigns.push('aomori');
      state.progress.counters[interPrefectureArrivalKey(id)] = 1;
      state.progress.counters['story.iwate-arrival'] = 1;
    }
    state.progress.position = { x: x * 16, y: y * 16 };
    state.progress.fieldSnapshot.facing = 'up';
    Object.assign(state.progress.counters, {
      'story.prologue': 1,
      'story.hero-identity': 1,
      'story.aomori.first-wild': 2,
      ['story.town.' + id]: 1,
      ['visit:' + id + '-field']: 1,
      ['visit:' + id + '-town']: 1,
    });
    await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
      times: 1,
    });
    await page.goto('/');
    await seedFirstSaveSlot(page, state);
    await page.getByRole('menuitem', { name: 'つづきから' }).tap();
    await page.getByRole('button', { name: /スロット 1.*あおい/ }).tap();
    const arrive = async (map: string, tile: string) => {
      await page.waitForFunction(
        ([id, position]) =>
          document.querySelector<HTMLCanvasElement>('canvas[data-input-ready=true]:not([data-field-loading])')
            ?.dataset.playerTile === position && document.getElementById(id)?.dataset.fieldTile === position,
        [id + '-' + map + '-3d', tile] as const,
      );
    };
    const up = page.locator('.nq-direction-pad-up');
    const down = page.locator('.nq-direction-pad-down');
    await arrive('field', [x, y].join(','));
    const field = '#' + id + '-field-3d';
    const original = await page.locator(field).evaluateHandle((canvas) => canvas);
    for (let round = 0; round < 2; round++) {
      await up.tap();
      await arrive('field', [x, y - 1].join(','));
      // 初期配置時の再入場防止は維持する。切替後の一歩目には待ちを挟まない。
      await page.waitForTimeout(420);
      await up.tap();
      await arrive('town', '25,35');
      await down.tap();
      await arrive('town', '25,36');
      expect(await page.locator('.nq-atitle').isVisible()).toBe(false);
      if (!round) await page.screenshot({ path: info.outputPath('town-first-step.png') });
      for (let row = 37; row < exitY; row++) {
        await down.tap();
        await arrive('town', '25,' + row);
      }
      await down.tap();
      await arrive('field', [x, y - 1].join(','));
      await down.tap();
      await arrive('field', [x, y].join(','));
      expect(await page.locator('.nq-atitle').isVisible()).toBe(false);
      expect(
        await original.evaluate((canvas, selector) => canvas === document.querySelector(selector), field),
      ).toBe(true);
      await expect(page.locator('canvas[data-field-tile]')).toHaveCount(1);
      if (!round) await page.screenshot({ path: info.outputPath('field-first-step.png') });
    }
  });
}

async function openKokugoAtlas(page: Page, state: ReturnType<typeof createNewGame>) {
  // Prepare the slot on the game's origin before the first boot. The helper reloads into the real title.
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await expect(page.getByRole('button', { name: 'メニュー', exact: true })).toBeVisible();
  const calls = await page.evaluateHandle(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as { roadmapViewModel(): unknown };
    const original = scene.roadmapViewModel.bind(scene);
    let count = 0;
    scene.roadmapViewModel = () => {
      count++;
      return original();
    };
    return () => count;
  });
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  expect(await calls.evaluate((read) => read())).toBe(0);
  await page
    .locator('.nq-menu-home')
    .getByRole('button', { name: /がくしゅう/ })
    .tap();
  await expect(page.locator('.nq-learning-book-kokugo')).toBeVisible();
  expect(await calls.evaluate((read) => read())).toBe(1);
  await page.locator('.nq-learning-book-kokugo').tap();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.locator('main')).toHaveAttribute('data-subject', 'kokugo');
  return atlas;
}

test('横画面で暗証番号を入力して保護者設定を開ける', async ({ page }, info) => {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.settings.bgmVolume = 0.45;
  state.settings.seVolume = 0.55;
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  await page.getByRole('button', { name: 'せってい', exact: true }).tap();
  await page
    .getByRole('dialog', { name: 'せってい' })
    .getByRole('button', { name: /ほごしゃ/ })
    .tap();
  const parent = page.getByRole('dialog', { name: /ほごしゃ/ });
  const pin = parent.getByLabel('あんしょうばんごう');
  await pin.tap();
  await expect(pin).toHaveAttribute('inputmode', 'numeric');
  await pin.fill('123456');
  await page.screenshot({ path: info.outputPath('parent-pin-landscape.png') });
  await parent.getByRole('button', { name: 'ひらく' }).tap();
  await expect(parent.locator('.nq-parent-content')).toBeVisible();
  const volumes = parent.locator('.nq-parent-sliders input[type="range"]');
  const bgm = volumes.first();
  await expect(bgm).toHaveValue('0.45');
  await expect(bgm.locator('..')).toContainText('45%');
  await expect(volumes.nth(1)).toHaveValue('0.55');
  await expect(volumes.nth(1).locator('..')).toContainText('55%');
  await bgm.tap();
  await expect(bgm).toHaveValue('0.5');
  await expect(bgm.locator('..')).toContainText('50%');
  expect(await page.evaluate(() => window.__nq.registry.get('game').settings.bgmVolume)).toBe(0.5);
  const text = parent.getByRole('textbox', { name: 'セーブデータJSON' });
  const field = page.locator('canvas[data-player-tile]');
  const position = await field.getAttribute('data-player-tile');
  await text.tap();
  for (const key of 'wasdWASD') await page.keyboard.press(key);
  await expect(text).toHaveValue('wasdWASD');
  await expect(field).toHaveAttribute('data-player-tile', position!);
  const grade = parent.getByRole('combobox', { name: /出題|しゅつだい/ });
  await grade.tap();
  await grade.selectOption('6');
  await expect.poll(() => page.evaluate(() => window.__nq.registry.get('bankGrade'))).toBe(6);
  await expect(grade).toHaveValue('6');
});

test('復習で誤答したあとにノートへ戻り、同じ問題を解き直せる', async ({ page }, info) => {
  test.setTimeout(90_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.learning.mistakes.push('sansu.g1.tokei.0002');
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  await page.locator('.nq-menu-card-mistakes').tap();
  const start = page.getByRole('button', { name: /やってみる/ });
  const openQuestion = async () => {
    await start.tap();
    const frame = page.locator('.nqn-question .nq-bq');
    await expect(frame.locator('#nq-question-prompt')).toContainText('とけいを みよう');
    // The stepped entrance can hold the same bounds across two frames, then move the tap target.
    await frame.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
  };
  await openQuestion();
  await page.getByRole('button', { name: /もどる/ }).tap();
  await expect(start).toBeVisible();
  expect(await page.evaluate(() => window.__nq.registry.get('game').learning.attempts.length)).toBe(0);
  await openQuestion();
  await page
    .locator('.nq-choice')
    .filter({ hasText: /^.*6じ 30ぷん$/ })
    .tap();
  await page.locator('.nq-review-next').tap();
  await expect(page.getByText('ときなおす ▶')).toBeVisible();
  await page.screenshot({ path: info.outputPath('notebook-wrong-answer.png') });
  await page.getByRole('button', { name: /もどる/ }).tap({ timeout: 4_000 });
  await openQuestion();
});

test('横画面の国語の技マップが自分の進捗を表示し、必要な単元に戻れる', async ({ page }, info) => {
  test.setTimeout(150_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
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
  const atlas = await openKokugoAtlas(page, state);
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
  await expect(page.locator('.nq-bq-slot .nq-q')).toBeVisible();
});

test('国語の技の成長ゲージは次のレベルに必要な2単元のうちクリアした1単元を表示する', async ({ page }) => {
  test.setTimeout(150_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  const state = createNewGame({ name: 'ハル', grade: 3 });
  state.progress.counters['story.prologue'] = 1;
  const skillId = 'sk-kokugo-3-reading';
  state.player.skills.push(skillId);
  // 習得条件とLv.3まで、およびLv.4の「物語③」を満点にする。「説明文②」は最後の1問を残す。
  for (const unit of [
    'kokugo.g2.reading-sequence',
    'kokugo.g2.legacy-jpn-2-3',
    'kokugo.g3.legacy-jpn-3-7',
    'kokugo.g3.legacy-jpn-3-10',
    'kokugo.g3.legacy-jpn-3-19',
  ] as const) {
    for (const id of questions[unit]) state.progress.counters['kokugo-perfect:' + id] = 1;
  }
  for (const id of questions['kokugo.g3.legacy-jpn-3-20'].slice(0, -1))
    state.progress.counters['kokugo-perfect:' + id] = 1;
  const atlas = await openKokugoAtlas(page, state);
  await atlas.getByRole('combobox', { name: '技の学年' }).selectOption('3');
  await atlas.locator('[data-skill-id="' + skillId + '"]').tap();
  const panel = atlas.locator('aside');
  await expect(panel.getByRole('heading', { level: 2, name: 'だんらくのや Lv.3' })).toBeVisible();
  const growth = panel.locator('.level-box');
  await expect(growth.getByText('Lv.4まで', { exact: true })).toBeVisible();
  const meter = growth.locator('.level-meter');
  await expect(meter.getByText('1 / 2 単元', { exact: true })).toBeVisible();
  const bar = meter.getByRole('progressbar', { name: 'だんらくのや Lv.4まで', exact: true });
  await expect(bar).toHaveAttribute('aria-valuetext', '1 / 2 単元');
  await expect(bar).toHaveJSProperty('value', 1);
  await expect(bar).toHaveJSProperty('max', 2);
});

test('技のバトル効果を習得前とレベルアップ後で見分け、必要な単元に移れる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.goto('/learning-atlas/math-atlas.html?skill=sk-tashizan-giri');
  const panel = page.locator('aside');
  const ability = panel.locator('.skill-ability');
  const heading = panel.getByRole('heading', { level: 2 });
  await expect(heading).toHaveAccessibleName('たしざんぎり Lv.1');
  const growth = panel.locator('.level-box');
  await expect(growth.getByText('Lv.2まで', { exact: true })).toBeVisible();
  await expect(growth.locator('.level-meter').getByText('0 / 1 単元', { exact: true })).toBeVisible();
  await expect(ability.getByRole('heading', { name: 'バトルでの効果', exact: true })).toBeVisible();
  await expect(ability.locator('.ability-kind')).toHaveText('いつものわざ');
  const stats = ability.locator('.ability-stats dd');
  await expect(stats).toHaveText(['31', '88%', '18']);
  async function expectStatsRow(resourceLabel: string) {
    const values = ability.locator('.ability-values');
    const icon = values.getByRole('img', { name: 'ミズ', exact: true });
    await expect(ability.locator('img')).toHaveCount(1);
    await expect(icon).toBeVisible();
    await expect.poll(() => icon.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(ability).not.toContainText(/ぞくせい|よくきく|2\s*倍|×\s*2/);
    await expect(panel).not.toContainText('ゲージをためる', { useInnerText: true });
    await expect(values.locator('dt')).toHaveText(['いりょく', 'めいちゅう', resourceLabel]);
    const row = (await values.boundingBox())!;
    const image = (await icon.boundingBox())!;
    let rightEdge = image.x + image.width;
    for (const field of await values.locator('.ability-stats > div').all()) {
      const bounds = (await field.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(rightEdge - 1);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(row.x + row.width + 1);
      expect(image.y).toBeLessThan(bounds.y + bounds.height);
      expect(image.y + image.height).toBeGreaterThan(bounds.y);
      rightEdge = bounds.x + bounds.width;
      const label = await field.locator('dt').evaluate((dt) => {
        const range = document.createRange();
        range.selectNodeContents(dt);
        const rects = [...range.getClientRects()];
        const sameLine = Math.max(...rects.map((r) => r.top)) < Math.min(...rects.map((r) => r.bottom));
        return { sameLine, width: range.getBoundingClientRect().width };
      });
      expect(label.sameLine).toBe(true);
      expect(label.width).toBeLessThanOrEqual(bounds.width + 1);
    }
  }
  await expectStatsRow('MP');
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
  await expect(stats).toHaveText(['34', '92%', '18']);
  await expect(ability).not.toContainText(/Lv\.2\s*のとき/);
  await expect(heading).toHaveAccessibleName('たしざんぎり Lv.1');
  await panel.locator('.growth-unit[data-unit="sansu.g1.tashizan"]').tap();
  await panel.getByRole('button', { name: '最後の1問を満点にした例' }).tap();
  await page.locator('#skills').tap();
  await page.locator('[data-skill-id="sk-tashizan-giri"]').tap();
  await expect(heading).toHaveAccessibleName('たしざんぎり Lv.2');
  await expect(stats).toHaveText(['34', '92%', '18']);
  await page.screenshot({ path: info.outputPath('learned-skill-effect.png') });

  await page.goto('/learning-atlas/math-atlas.html');
  await page.getByRole('combobox', { name: '技の学年' }).selectOption('1');
  const normalCard = page.locator('[data-skill-id="sk-tashizan-giri"]');
  const chargeCard = page.locator('[data-skill-id="sk-math-1-08"]');
  await expect(normalCard).toHaveAttribute('aria-description', 'いつものわざ');
  await expect(normalCard.locator('.sa-charge-label')).toHaveCount(0);
  await expect(chargeCard).toHaveAttribute('data-owned', 'false');
  await expect(chargeCard.locator('.sa-charge-label')).toHaveText('チャージ技');
  await expect(page.locator('.sa-key .sa-charge-label')).toBeVisible();
  await page.screenshot({ path: info.outputPath('roadmap-charge-card.png') });
  await chargeCard.tap();
  await expect(heading).toHaveAccessibleName('プラスマイナスダンス');
  await expect(ability).not.toContainText(/おぼえたとき|Lv\.1\s*のとき/);
  await expect(ability.locator('.ability-kind')).toHaveText('チャージ技');
  await expect(stats).toHaveText(['27', '88%', '50']);
  await expectStatsRow('消費ゲージ');
  expect(await fitsPanel()).toBe(true);
  await page.screenshot({ path: info.outputPath('unlearned-skill-effect.png') });
  await panel.locator('.requirement-left').first().tap();
  await expect(page.locator('#units')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ua-needed.ua-selected')).toBeVisible();
});

test('プラスマイナスダンスの習得済み3レベルは、Lv.4の試し見中も緑に残る', async ({ page }) => {
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.goto('/learning-atlas/math-atlas.html?history=sk-math-1-08');
  const panel = page.locator('aside');
  const heading = panel.getByRole('heading', { level: 2 });
  const levels = panel.locator('.level-choices');

  await expect(heading).toHaveAccessibleName('プラスマイナスダンス Lv.2');
  await levels.getByRole('button', { name: 'Lv.3', exact: true }).tap();
  await panel.locator('.growth-unit[data-unit="sansu.g1.kuriagari-kurisagari"]').tap();
  await expect(panel.getByRole('button', { name: '詳細を閉じる' })).toBeVisible();
  await panel.getByRole('button', { name: '最後の1問を満点にした例' }).tap();
  await page.locator('#skills').tap();
  const dance = page.locator('[data-skill-id="sk-math-1-08"]');
  await expect(dance).toHaveAttribute('data-owned', 'true');
  await expect(dance.locator('.sa-charge-label')).toHaveText('チャージ技');
  await dance.tap();
  await expect(heading).toHaveAccessibleName('プラスマイナスダンス Lv.3');
  await expect(panel.getByRole('button', { name: '詳細を閉じる' })).toHaveCount(0);

  const learned = levels.locator('button[data-learned="true"]');
  const pressed = levels.getByRole('button', { pressed: true });
  async function expectLearnedLevels() {
    await expect(learned).toHaveText(['Lv.1', 'Lv.2', 'Lv.3']);
    for (const button of await learned.all()) {
      const [red, green, blue] = await button.evaluate((node) =>
        getComputedStyle(node).backgroundColor.match(/\d+/g)!.map(Number),
      );
      expect(green).toBeGreaterThan(Math.max(red!, blue!));
    }
  }
  await expect(pressed).toHaveText('Lv.3');
  await expectLearnedLevels();
  const current = levels.getByRole('button', { name: 'Lv.3', exact: true });
  const future = levels.getByRole('button', { name: 'Lv.4', exact: true });
  const futureFill = await future.evaluate((node) => getComputedStyle(node).backgroundColor);
  await expect(current).not.toHaveCSS('box-shadow', 'none');
  await expect(future).toHaveCSS('box-shadow', 'none');
  await expect(current).not.toHaveCSS('background-color', futureFill);
  await future.tap();
  await expect(pressed).toHaveText('Lv.4');
  await expect(future).toHaveCSS('background-color', futureFill);
  await expect(future).not.toHaveCSS('box-shadow', 'none');
  await expect(current).toHaveCSS('box-shadow', 'none');
  await expectLearnedLevels();
  await expect(heading).toHaveAccessibleName('プラスマイナスダンス Lv.3');

  await dance.tap();
  await expect(panel).toBeHidden();
});

test('かけ算の成長と習得を同じ単元でたどれる', async ({ page }, info) => {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/learning-atlas/math-atlas.html?skill=sk-math-3-03');
  const panel = page.locator('aside');
  const hammer = page.getByRole('button', { name: /かけざんハンマー.*レベル/ });
  const parentIds = await Promise.all(
    ['くくラッシュ', 'だんのうねり'].map((name) =>
      page.locator('.sa-skill').filter({ hasText: name }).getAttribute('data-skill-id'),
    ),
  );
  const incoming = page.locator('path[data-to="sk-math-3-03"][data-kind="growth"]');
  const parents = () =>
    incoming.evaluateAll((paths) => paths.map((path) => path.getAttribute('data-from')).sort());
  await expect.poll(parents).toEqual(parentIds.sort());
  await page.getByRole('button', { name: '全体', exact: true }).tap();
  await expect.poll(parents).toEqual(parentIds);
  await expect(hammer).toBeInViewport();
  await page.screenshot({ path: info.outputPath('hammer-shared-unit-links.png') });
  const shared = panel.locator('.shared-units');
  await shared.locator('summary').tap();
  const review = shared.getByRole('button', { name: /かけ算のおさらい/ });
  await expect(review).toContainText('くくラッシュ');
  await expect(review).toContainText('だんのうねり');
  await review.tap();
  await expect(page.locator('#units')).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('かけ算のおさらい');
  await expect(panel.getByRole('button', { name: 'かけざんハンマー', exact: true })).toBeVisible();
  await panel.getByRole('button', { name: /くくラッシュ.*Lv\.3/ }).tap();
  await expect(panel.locator('.level-choices button[aria-pressed="true"]')).toHaveText('Lv.3');
});

test('横に広い分岐でも最初から全体と選んだ技が収まる', async ({ page }) => {
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.goto('/learning-atlas/math-atlas.html?subject=shakai&map=skills&skill=sk-shakai-g3-map');
  const focus = page.locator('.sa-focus[data-skill-id="sk-shakai-g3-map"]');
  await expect(page.getByRole('button', { name: 'このあたり', exact: true })).toHaveCount(0);
  await expect(focus).toBeInViewport({ ratio: 0.99 });
  await page.getByRole('button', { name: '全体', exact: true }).tap();
  await expect(focus).toBeInViewport({ ratio: 0.99 });
});

test('かけざんハンマーの全レベルを試し見し、筆算クリアで同じ技が育つ', async ({ page }, info) => {
  test.setTimeout(90_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  const atlasPath = '/learning-atlas/math-atlas.html';
  const panel = page.locator('aside');
  const levels = panel.locator('.level-choices');
  const ability = panel.locator('.skill-ability');
  const heading = panel.getByRole('heading', { level: 2 });
  const hammer = page.locator('.sa-skill').filter({ hasText: 'かけざんハンマー' });

  async function expectStats(level: number, power: number, accuracy: number, resourceValue: number) {
    await expect(levels.getByRole('button', { name: 'Lv.' + level, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(ability.locator('.ability-stats dd')).toHaveText([
      String(power),
      accuracy + '%',
      String(resourceValue),
    ]);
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
  await expect(heading).toHaveAccessibleName('かけざんハンマー');
  await expect(panel.locator('.top')).toContainText('これからおぼえる技');
  await expectStats(1, 120, 88, 50);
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
    await expectStats(level, power, accuracy, 50);
    await expect(panel.locator('.stage-detail h3')).toContainText('Lv.' + level);
    await expect(panel.locator('.growth-unit')).toHaveCount(1);
    await expect(panel.locator('.growth-unit')).toContainText(unit);
  }
  await expect(heading).toHaveAccessibleName('かけざんハンマー');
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
  await hammer.tap();
  await expect(panel).toBeHidden();
  await hammer.tap();
  await expectStats(1, 120, 88, 50);

  await page.goto(atlasPath + '?skill=sk-math-3-03');
  await expect(hammer).toHaveAttribute('data-level', '1');
  await expectStats(1, 120, 88, 50);
  await levels.getByRole('button', { name: 'Lv.2', exact: true }).tap();
  await expectStats(2, 140, 92, 50);
  await expect(hammer).toHaveAttribute('data-level', '1');
  await panel.getByRole('button', { name: /かけ算の筆算（×１けた）/ }).tap();
  await panel.getByRole('button', { name: '最後の1問を満点にした例' }).tap();
  await expect(panel.locator('.reward').filter({ hasText: 'かけざんハンマー' })).toHaveText([
    'かけざんハンマーが Lv.2 にアップ！',
  ]);
  await page.locator('#skills').tap();
  await hammer.tap();
  await expect(hammer).toHaveAttribute('data-level', '2');
  await expectStats(2, 140, 92, 50);
  await expect(heading).toHaveAccessibleName('かけざんハンマー Lv.2');
  await page.screenshot({ path: info.outputPath('hammer-learned-lv2-landscape.png') });

  await hammer.tap();
  await expect(panel).toBeHidden();
  await page.getByRole('combobox', { name: '技の学年' }).selectOption('1');
  await page.locator('[data-skill-id="sk-tashizan-giri"]').tap();
  await expect(panel.locator('.level-box')).toHaveText('最高レベル');
  await expect(panel.locator('.level-box').getByRole('progressbar')).toHaveCount(0);
  await levels.getByRole('button', { name: 'Lv.1', exact: true }).tap();
  await expectStats(1, 31, 88, 18);
  await expect(ability).not.toContainText(/Lv\.1\s*のとき/);
  await expect(heading).toHaveAccessibleName('たしざんぎり Lv.4');
  // Scroll even when the last growth unit already fits above the fold.
  await panel.locator('.shared-units summary').tap();
  await panel.locator('.shared-units .item').last().scrollIntoViewIfNeeded();
  expect(
    await heading.evaluate((title) => {
      const aside = title.closest('aside')!;
      const rect = title.getBoundingClientRect();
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

  for (const [name, retired, current, lower, upper, unit] of [
    ['ぶんすうカット', 'sk-math-3-08', 'sk-math-2-06', '2', '3', '分数'],
    ['そろばんはじき', 'sk-math-4-abacus', 'sk-math-3-04', '3', '4', 'そろばん'],
    ['ひょうとグラフ', 'sk-math-4-07', 'sk-math-3-12', '3', '4', '表とぼうグラフ'],
  ] as const) {
    await page.goto('/learning-atlas/math-atlas.html?history=' + retired);
    const heading = panel.getByRole('heading', { level: 2, name: name + ' Lv.2', exact: true });
    await expect(heading).toBeVisible();
    await expect(stages.getByRole('button', { name: 'Lv.2', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const card = page.locator('.sa-skill').filter({ hasText: name });
    await card.tap();
    await expect(panel).toBeHidden();
    await page.getByRole('button', { name: '全体', exact: true }).tap();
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
    const resource = panel.locator('.ability-stats > div').last();
    if (name === 'そろばんはじき') {
      await expect(resource.locator('dt')).toHaveText('消費ゲージ');
      await expect(resource.locator('dd')).toHaveText('50');
      await page.screenshot({ path: info.outputPath('abacus-growth-level-landscape.png') });
    } else {
      await expect(resource.locator('dt')).toHaveText('MP');
      await expect(resource.locator('dd')).toHaveText('12');
    }
  }
});

test('スマホのタイトルでセーブ枠をタップして戻れる。見た目の8項目を選んで旅を始められる', async ({
  page,
}, testInfo) => {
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
  await slots.getByRole('button', { name: /スロット 1/ }).tap();
  const setup = page.getByRole('dialog', { name: 'たびの じゅんび' });
  await setup.getByRole('button', { name: 'もどる' }).tap();
  await expect(start).toBeVisible();
  await start.tap();
  await slots.getByRole('button', { name: /スロット 1/ }).tap();
  await expect(setup.getByRole('combobox')).toHaveCount(0);
  const avatar = setup.getByRole('img', { name: 'しゅじんこうの みため' });
  await expect(avatar).toHaveAttribute('height', '500');
  await expect
    .poll(() =>
      avatar.evaluate((canvas: HTMLCanvasElement) => {
        const { width, height } = canvas;
        const data = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
        const rows = Array.from({ length: height }, (_, y) =>
          data.subarray(y * width * 4, (y + 1) * width * 4).some((alpha, i) => i % 4 === 3 && alpha >= 128),
        );
        return (
          rows.indexOf(true) > 0 &&
          rows.indexOf(true) <= height * 0.12 &&
          rows.lastIndexOf(true) >= height * 0.9
        );
      }),
    )
    .toBe(true);
  const shapes = setup.locator('.nq-step-shapes button');
  const colors = setup.locator('.nq-step-colors button');
  const checkShapes = async (count: number) => {
    await expect(shapes).toHaveCount(count);
    await expect(setup.locator('.nq-step-shapes img')).toHaveCount(count);
    await expect(setup.locator('.nq-step-shapes canvas')).toHaveCount(0);
  };
  await checkShapes(4);
  await expect(colors).toHaveCount(0);
  const bodies = new Set<string>();
  for (const name of ['ふつう', 'すらっと', 'ふんわり', 'こがら']) {
    const choice = setup.getByRole('button', { name: 'たいけい：' + name, exact: true });
    await expect(choice).toBeInViewport();
    await choice.tap();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(async () => {
        const image = await avatar.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
        if (bodies.has(image)) return false;
        bodies.add(image);
        return true;
      })
      .toBe(true);
  }
  expect(await setup.evaluate((element) => element.scrollHeight <= element.clientHeight + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('body-landscape.png') });
  await setup.getByRole('button', { name: 'つぎへ' }).tap();
  await checkShapes(4);
  await expect(colors).toHaveCount(8);
  const seen = new Set<string>();
  for (let style = 0; style < 4; style++) {
    await shapes.nth(style).tap();
    await expect(shapes.nth(style)).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(async () => {
        const current = await avatar.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
        seen.add(current);
        return seen.size;
      })
      .toBe(style + 1);
  }
  await page.screenshot({ path: testInfo.outputPath('haircuts-landscape.png') });
  for (const label of ['かみ 3', 'かみがた 2']) {
    const option = setup.getByRole('button', { name: label, exact: true });
    await option.tap();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
  }
  const next = setup.getByRole('button', { name: 'つぎへ' });
  const back = setup.getByRole('button', { name: 'まえへ' });
  const navigationPosition = async () =>
    (await Promise.all([back.boundingBox(), next.boundingBox()])).map((box) => ({
      x: Math.round(box!.x * 100) / 100,
      y: Math.round(box!.y * 100) / 100,
    }));
  const initialPosition = await navigationPosition();
  await next.tap();
  expect(await navigationPosition()).toEqual(initialPosition);
  await checkShapes(3);
  const eyes = setup.getByRole('button', { name: 'めの かたち 2', exact: true });
  await eyes.tap();
  await expect(eyes).toHaveAttribute('aria-pressed', 'true');
  await expect(colors).toHaveCount(8);
  await colors.last().tap();
  await expect(colors.last()).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: testInfo.outputPath('eyes-landscape.png') });
  await next.tap();
  expect(await navigationPosition()).toEqual(initialPosition);
  await expect(colors).toHaveCount(7);
  const skin = setup.getByRole('button', { name: 'はだ 6', exact: true });
  await skin.tap();
  await expect(skin).toHaveAttribute('aria-pressed', 'true');
  await checkShapes(3);
  const before = await avatar.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await shapes.nth(1).tap();
  await expect(shapes.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() => avatar.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL()))
    .not.toBe(before);
  const faces = setup.locator('.nq-step-shapes button');
  await expect(faces).toHaveCount(3);
  await faces.nth(1).tap();
  await expect(faces.nth(1)).toHaveAttribute('aria-pressed', 'true');
  const fits = await setup.evaluate((element) => element.scrollHeight <= element.clientHeight + 1);
  expect(fits).toBe(true);
  await expect(setup.getByRole('button', { name: 'はじめる' })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('appearance-landscape.png') });
  await next.tap();
  expect(await navigationPosition()).toEqual(initialPosition);
  await expect(colors).toHaveCount(10);
  await colors.nth(7).tap();
  await expect(colors.nth(7)).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: testInfo.outputPath('clothes-landscape.png') });
  await setup.getByRole('button', { name: 'はじめる' }).tap();
  await expect
    .poll(() => page.evaluate(() => window.__nq.registry.get('game')?.player.appearance), { timeout: 30_000 })
    .toEqual({ bodyType: 3, hairStyle: 1, hair: 2, eyes: 1, eyeColor: 7, faceShape: 1, skin: 5, cloth: 7 });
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

test('東日本の相手を選び、二段階の変身を見てから別の相手と戦える', async ({ page }, info) => {
  test.setTimeout(150_000);
  const size = page.viewportSize()!;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(
    '/?debug=battle&battleView=3d&party=aomori&enemy=hokkaido-kitakon&arena=forest&lv=5&pick=1',
  );
  await expect(page.locator('#nq-orientation-notice')).toBeVisible();
  await page.setViewportSize({ width: size.height, height: size.width });
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  const dialog = page.locator('.orchard-selection');
  const areas = dialog.getByRole('combobox');
  await expect(areas).toHaveValue('hokkaido', { timeout: 60_000 });
  await expect(dialog.locator('[data-opponent]')).toHaveCount(15);
  expect(
    await dialog.locator('.picker-actor-name').evaluateAll((names) =>
      names.every((name) => {
        const card = name.parentElement!.getBoundingClientRect();
        const label = name.getBoundingClientRect();
        return label.left >= card.left && label.right <= card.right;
      }),
    ),
  ).toBe(true);
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  const field = page.locator('.nq-orchard-field');
  await expect(field).toBeVisible();
  await expect(field.locator('canvas')).toBeHidden();
  const preview = dialog.locator('.picker-picture .picker-portrait');
  const model = dialog.locator('.picker-model');
  await expect(model).toBeVisible();
  await expect(model.or(preview).filter({ visible: true })).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('east-cast.png') });
  const before = await model.screenshot();
  await dialog.getByRole('button', { name: 'まわす' }).tap();
  await expect.poll(async () => !(await model.screenshot()).equals(before)).toBe(true);
  await areas.selectOption('east-guardians');
  await dialog.locator('[data-opponent="tohoku-boss-rokufuyu"]').tap();
  const form = dialog.locator('.picker-form');
  const initial = await preview.getAttribute('style');
  await form.tap();
  await expect(form).toHaveText('つぎのすがた');
  const middle = await preview.getAttribute('style');
  expect(middle).not.toEqual(initial);
  await form.tap();
  await expect(form).toHaveText('もとのすがた');
  await expect(preview).not.toHaveAttribute('style', middle!);
  await page.screenshot({ path: info.outputPath('east-boss.png') });
  await form.tap();
  await expect(preview).toHaveAttribute('style', initial!);
  await areas.selectOption('tokyo');
  await dialog.locator('[data-opponent="tokyo-musasabyun"]').tap();
  await expect(form).toHaveCount(0);
  await dialog.locator('[data-arena="mountain"]').tap();
  await dialog.locator('.picker-start').tap();
  await expect(page).toHaveURL(/enemy=tokyo-musasabyun&arena=mountain/);
  await expect(
    page.locator('.nq-orchard-field[data-enemy="tokyo-musasabyun"][data-ground="mountain"] canvas'),
  ).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').tap();
  const skill = page.locator('.nq-cmd[data-cmd="skill"]');
  await expect(skill).toBeVisible();
  await page.screenshot({ path: info.outputPath('east-battle.png') });
  await skill.tap();
  await page.locator('[data-skill]:not(.nq-opt-off)').first().tap();
  await expect(page.locator('.nq-bq')).toBeVisible();
});

test('戦闘で画像の読み込み後に回答へフォーカスする', async ({ page }) => {
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: height, height: width });
  // 戦闘開始時の先読みでも同じ画像を使う。入場前から時計の通信だけを保留する。
  let releaseClock!: () => void;
  const clockReady = new Promise<void>((resolve) => {
    releaseClock = resolve;
  });
  await page.route('**/questions/sansu/g1/tokei/clock-03-30.svg', async (route) => {
    await clockReady;
    await route.continue();
  });
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=8', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Battle') as unknown as {
      bank: QuestionBank;

      runQuestion(query: QuestionQuery, title: string, subject: string, hint: string): Promise<unknown>;
    };
    void scene.runQuestion(
      {
        subject: 'sansu',
        gradeRange: [1, 1],
        units: ['sansu.g1.tokei'],
        excludeIds: scene.bank
          .subject('sansu')
          .filter(({ id, unit }) => unit === 'sansu.g1.tokei' && id !== 'sansu.g1.tokei.0002')
          .map(({ id }) => id),
      },
      'とけい',
      'sansu',
      '',
    );
  });
  const question = page.getByRole('dialog', { name: 'とけい' });
  try {
    await expect(question.locator('.nq-question-image-loading')).toBeVisible();
    await expect(question.locator('.nq-question-pending .nq-q-prompt')).toBeVisible();
    await expect(question.locator('.nq-timer-fill')).toHaveCount(0);
    await expect(question).toBeFocused();
  } finally {
    releaseClock();
  }
  await expect(question.locator('.nq-q-prompt-img')).toBeVisible();
  await expect(question.locator('.nq-choice').first()).toBeFocused();
  await question.locator('.nq-choice').first().tap();
  await expect(question.locator('.nq-review-next')).toBeVisible();
});

test('スマホでチャージ技を選んだ仲間が先に倒れてもMPとゲージを消費しない', async ({ page }, info) => {
  test.setTimeout(120_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=8', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').tap();
  const command = page.locator('[data-cmd="skill"]');
  await expect(command).toBeVisible();
  await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle') as unknown as {
      state: BattleState;
      time: { timeScale: number };
      tweens: { timeScale: number };
      content: ContentIndex;
      syncViews(): void;
      showCommands(): void;
      askSkill(): Promise<ActionResult>;
    };
    battle.time.timeScale = 8;
    battle.tweens.timeScale = 8;
    const { state } = battle;
    const skill = battle.content.skills.get('sk-kazoe-giri')!;
    // Keep the first-grade question mapping while giving the test companion a gauge cost.
    skill.costGauge = 50;
    const definition = battle.content.monsters.get('aomori-nebutan')!;
    const partner = {
      ...state.ally.hero,
      id: 'charge-partner',
      refId: definition.id,
      name: definition.name,
      element: definition.element,
      isHero: false as const,
      skills: [skill.id],
      skillMp: { [skill.id]: 2 },
      hp: 1,
      stats: { ...definition.baseStats, spd: 1 },
    };
    state.ally.monsters = [partner];
    state.ally.activeMonsterIndex = 0;
    state.companion = { id: partner.id, name: partner.name, activeSkill: null, passiveSkill: null };
    state.player.subjectGauges.sansu = 50;
    state.enemy.stats.spd = 999;
    state.enemy.skills = [];
    state.ruleset = {
      ...state.ruleset,
      enemyTactics: {
        ...state.ruleset.enemyTactics,
        weights: { attack: 1, skill: 0, defend: 0 },
      },
    };
    battle.askSkill = async () => ({ score: 1, timeMs: 1, attempts: 1 });
    battle.syncViews();
    battle.showCommands();
  });
  const enemyHp = await page.getByRole('meter', { name: 'リンゴロン HP' }).textContent();
  await command.tap();
  await page.locator('[data-charge-toggle]').tap();
  const partnerSkill = page.locator('[data-skill="sk-kazoe-giri"][data-actor="charge-partner"]');
  await expect(partnerSkill).toBeEnabled();
  await page.screenshot({ path: info.outputPath('charge-before-knockout.png') });
  await partnerSkill.tap();
  await expect(command).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole('meter', { name: 'リンゴロン HP' })).toHaveText(enemyHp!);
  const remaining = await page.evaluate(() => {
    const { state } = window.__nq.scene.getScene('Battle') as unknown as { state: BattleState };
    const partner = state.ally.monsters[0]!;
    return {
      hp: partner.hp,
      mp: partner.skillMp?.['sk-kazoe-giri'],
      gauge: state.player.subjectGauges.sansu,
    };
  });
  expect(remaining).toEqual({ hp: 0, mp: 2, gauge: 50 });
  await page.screenshot({ path: info.outputPath('charge-after-knockout.png') });
});

test('開封済みの特産品箱から名産装備をタップで回収できる', async ({ page }) => {
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: height, height: width });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.position = { x: 44 * 16, y: 90 * 16 };
  game.progress.fieldSnapshot.facing = 'up';
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'visit:aomori-field': 1,
  });
  const world = await (await page.request.get('/worldmap.json')).json();
  const aomori = world.regions[0].areas.find((area: { id: string }) => area.id === 'aomori');
  game.dex.motifs = aomori.stamps.map((id: string) => `aomori.${id}`);
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-player-tile', '44,90');
  const open = page.locator('.nq-context-action').filter({ hasText: /開|あける/ });
  await open.tap();
  const dialogue = page.locator('.nq-dlg');
  const cutin = page.locator('.nq-cutin');
  await expect(dialogue).toBeVisible();
  for (let i = 0; i < 8 && !(await cutin.isVisible()); i++) {
    if (await dialogue.isVisible()) await dialogue.press('Enter');
  }
  await expect(cutin).toBeVisible();
  const reward = () => page.evaluate(() => window.__nq.registry.get('game').inventory['aomori-meisan-ringo']);
  expect(await reward()).toBe(1);
  await cutin.tap();
  await expect(dialogue).toBeVisible();
  for (let i = 0; i < 8 && (await dialogue.isVisible()); i++) {
    await expect(dialogue.locator('.nq-dlg-text')).toHaveAttribute('aria-live', 'polite');
    await dialogue.locator('.nq-dlg-box').tap();
  }
  await expect(dialogue).toBeHidden();
  await expect(open).toBeHidden();
  expect(await reward()).toBe(1);
});

test('フィールドのHP欄は控えを含めず上下キーでスクロールできる', async ({ page }) => {
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: height, height: width });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.position = { x: 41 * 16, y: 87 * 16 };
  for (const [x, y] of [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const uid = `partner-${x}-${y}`;
    state.party.owned.push({ uid, monsterId: 'aomori-nebutan', level: 1, levelCap: 10, xp: 0 });
    state.party.team.push(uid);
    state.party.bagPlacements[`mon:${uid}`] = { x, y, rotated: false };
  }
  state.party.owned.push({
    uid: 'reserve',
    monsterId: 'aomori-nebutan',
    nickname: 'おるすばん',
    level: 1,
    levelCap: 10,
    xp: 0,
  });
  state.party.reserve = ['reserve'];
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  const hp = page.getByRole('list', { name: 'てもちの HP' });
  await expect(hp.getByRole('meter', { name: 'ハル HP' })).toBeVisible();
  await expect(hp.getByRole('meter', { name: 'ネブタン HP' })).toHaveCount(4);
  await expect(hp.getByRole('meter', { name: 'おるすばん HP' })).toHaveCount(0);
  expect(await page.evaluate(() => window.__nq.registry.get('game').party.reserve)).toEqual(['reserve']);
  await expect(hp).toHaveAttribute('tabindex', '0');
  await hp.focus();
  await page.keyboard.press('ArrowDown');
  await expect(hp).toBeFocused();
  await expect.poll(() => hp.evaluate((list) => list.scrollTop)).toBeGreaterThan(0);
  const cards = page.locator('.nq-menu-card');
  await cards.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(cards.nth(1)).toBeFocused();
});

async function openLandscapeFieldWithNebutan(page: Page) {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.counters['story.aomori.first-wild'] = 2;
  state.progress.position = { x: 41 * 16, y: 87 * 16 };
  state.player.hp = 12;
  state.party.owned.push({ uid: 'partner', monsterId: 'aomori-nebutan', level: 1, levelCap: 10, xp: 0 });
  state.party.team = ['partner'];
  state.party.bagPlacements['mon:partner'] = { x: 3, y: 0, rotated: false };
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  const menu = page.getByRole('button', { name: 'メニュー', exact: true });
  await expect(menu).toBeVisible({ timeout: 30_000 });
  return menu;
}

test('スマホのフィールドでメニューをタップして開ける', async ({ page, browserName }, testInfo) => {
  test.setTimeout(120_000);
  const menu = await openLandscapeFieldWithNebutan(page);
  await page.screenshot({ path: testInfo.outputPath('field-landscape.png') });
  await menu.focus();
  await menu.tap();
  const dialog = page.getByRole('dialog', { name: 'メニュー' });
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', { name: /とじる/ });
  await close.focus();
  await page.keyboard.press('z');
  await expect(dialog).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.tap();
  await dialog.getByRole('button', { name: 'セーブ', exact: true }).tap();
  await expect(page.getByText(/セーブしたよ/)).toBeVisible();
  const stay = page.getByRole('menuitem', { name: 'いいえ', exact: true });
  if (!(await stay.isVisible())) await page.locator('.nq-dlg-text').tap();
  const yes = page.getByRole('menuitem', { name: /はい$/ });
  await expect(yes).toHaveAttribute('aria-current', 'true');
  // Dialogue focuses the selected choice after render. Let that finish before moving to speech.
  await expect(yes).toBeFocused();
  await page.evaluate(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel() {},
        speak(utterance: SpeechSynthesisUtterance) {
          document.body.dataset.dialogueSpeech = utterance.text;
        },
      },
    });
  });
  const speak = page.locator('.nq-dlg-speak');
  await speak.press('z');
  await expect(page.locator('body')).toHaveAttribute('data-dialogue-speech', /セーブ/);
  await expect(stay).toBeVisible();
  await stay.tap();
  await menu.tap();
  await expect(dialog).toBeVisible();
  const partyHp = dialog.getByRole('list', { name: 'てもちの HP' });
  await expect(partyHp.getByRole('meter', { name: 'ハル HP' })).toHaveAttribute('aria-valuenow', '12');
  await expect(partyHp.getByRole('meter', { name: 'ネブタン HP' })).toBeVisible();
  await expect(partyHp.locator('.nq-menu-party-empty')).toHaveCount(2);
  const [partyBox, drawerBox] = await Promise.all([partyHp.boundingBox(), dialog.boundingBox()]);
  expect(partyBox!.x + partyBox!.width).toBeLessThan(drawerBox!.x);
  expect(partyBox!.y).toBeGreaterThan(drawerBox!.y + drawerBox!.height * 0.6);
  await page.screenshot({ path: testInfo.outputPath('field-menu-party-hp.png') });
  await dialog.getByRole('button', { name: 'おたから', exact: true }).tap();
  await expect(dialog.locator('.nq-treasure-page .nq-treasure-dex')).toBeVisible();
  await expect(dialog.getByRole('button', { name: /つぎの けん|まえの けん/ })).toHaveCount(0);
  const crest = dialog.locator('.nq-treasure-page .nq-treasure-set');
  const swipe = async (direction: -1 | 1) => {
    await dialog
      .locator('.nq-treasure-track')
      .evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
    const bounds = (await crest.boundingBox())!;
    const y = Math.round(bounds.y + bounds.height / 2);
    const x = Math.round(bounds.x + bounds.width * (direction === -1 ? 0.75 : 0.25));
    const end = x + Math.round(bounds.width / 2) * direction;
    if (browserName !== 'chromium') {
      const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, clientY: y };
      await crest.dispatchEvent('pointerdown', { ...touch, clientX: x });
      await crest.dispatchEvent('pointermove', { ...touch, clientX: end });
      await crest.dispatchEvent('pointerup', { ...touch, clientX: end });
      return;
    }
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: Math.round((x + end) / 2), y }],
      });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: end, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await session.detach();
    }
  };
  await swipe(-1);
  await expect(dialog.getByRole('heading', { name: /岩手/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('treasure-swipe-landscape.png') });
  await swipe(1);
  await expect(dialog.getByRole('heading', { name: /青森/ })).toBeVisible();
  await dialog.getByRole('button', { name: /もどる/ }).tap();
});

test('スマホの横画面で保護者画面を閉じると設定に戻る', async ({ page }) => {
  test.setTimeout(120_000);
  const menu = await openLandscapeFieldWithNebutan(page);
  await menu.tap();
  const dialog = page.getByRole('dialog', { name: 'メニュー' });
  await dialog.getByRole('button', { name: 'せってい', exact: true }).tap();
  const settings = page.getByRole('dialog', { name: 'せってい' });
  await settings.getByRole('button', { name: /ほごしゃ/ }).tap();
  const parent = page.getByRole('dialog', { name: /ほごしゃ/ });
  await expect(parent).toBeVisible();
  await parent.press('Escape');
  await expect(settings).toBeVisible();
});

test('スマホの横画面で図鑑の詳細をタップで閉じ、地方を切り替えられる', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const menu = await openLandscapeFieldWithNebutan(page);
  await menu.tap();
  const dialog = page.getByRole('dialog', { name: 'メニュー' });
  await dialog.getByRole('button', { name: 'ずかん', exact: true }).tap();
  await expect(dialog.getByRole('list', { name: 'てもちの HP' })).toHaveCount(0);
  const nebutan = dialog.getByRole('button', { name: /ネブタン/ });
  const record = dialog.locator('.nq-dex-travel-record');
  const closeRecord = record.getByRole('button', { name: /とじる/ });
  // A quick close must also work while the model is loading.
  await nebutan.tap();
  await closeRecord.tap({ timeout: 5_000 });
  await expect(record).toBeHidden();
  await nebutan.tap();
  const footprint = dialog.locator('.nq-dex-travel-size');
  await expect(footprint.locator('dd')).toHaveText('');
  await expect(footprint.getByLabel('1マス つかう')).toBeVisible();
  await expect(footprint.locator('.nq-dex-bag-cells i')).toHaveCount(1);
  const model = record.locator('canvas[data-model-id="aomori-nebutan"]');
  await expect(model).toBeVisible();
  await expect(model).toHaveAttribute('data-yaw', '-0.280');
  await page.screenshot({ path: testInfo.outputPath('dex-party-size-landscape.png') });
  await closeRecord.tap({ timeout: 5_000 });
  await expect(record).toBeHidden();
  const regions = dialog.locator('.nq-dex-region summary');
  const options = dialog.locator('.nq-dex-region-options');
  const allRegions = /全地方|ぜんちほう/;
  const tohoku = /東北|とうほく/;
  const toolbar = dialog.locator('.nq-menu-head > .nq-dex-toolbar');
  const back = dialog.locator('.nq-menu-head > .nq-menu-back');
  await expect(dialog.getByRole('button', { name: 'おたから', exact: true })).toHaveCount(0);
  const cards = dialog.locator('.nq-dex-card-number');
  await expect(regions).toHaveText(allRegions);
  await expect(cards.nth(9)).toHaveText('No.010');
  const allCount = await cards.count();
  const [regionBox, toolbarBox] = await Promise.all([regions.boundingBox(), toolbar.boundingBox()]);
  expect(regionBox!.x + regionBox!.width).toBeCloseTo(toolbarBox!.x + toolbarBox!.width, 0);
  const backBox = (await back.boundingBox())!;
  expect(regionBox!.x + regionBox!.width).toBeLessThan(backBox.x);
  expect(regionBox!.y + regionBox!.height / 2).toBeCloseTo(backBox.y + backBox.height / 2, 0);
  await regions.tap();
  await expect(options).toBeVisible();
  const optionsBox = (await options.boundingBox())!;
  expect(optionsBox.y).toBeCloseTo(regionBox!.y + regionBox!.height, 0);
  expect(optionsBox.x).toBeCloseTo(regionBox!.x, 0);
  expect(optionsBox.width).toBeCloseTo(regionBox!.width, 0);
  await page.screenshot({ path: testInfo.outputPath('dex-region-dropdown-landscape.png') });
  await options.getByRole('button', { name: tohoku }).tap();
  await expect(options).toBeHidden();
  await expect(regions).toHaveText(tohoku);
  expect(await cards.count()).toBeLessThan(allCount);
  await regions.press('Enter');
  await expect(options).toBeVisible();
  await regions.press('Escape');
  await expect(options).toBeHidden();
  await regions.tap();
  await options.getByRole('button', { name: allRegions }).tap();
  await expect(cards).toHaveCount(allCount);
  await dialog.getByRole('button', { name: /もどる/ }).tap();
});

test('新規青森の紙芝居をタップで送り、リンゴロン戦で技を選べる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const oldGround: string[] = [];
  page.on('request', (req) => {
    if (/\/aomori-(orchard-ground|orchard-tree-variants|sakura-tree|woodland-ridges).*\.webp/.test(req.url()))
      oldGround.push(req.url());
  });
  const screen = page.viewportSize()!;
  await page.goto('/');
  await expect(page.locator('#nq-orientation-notice')).toBeVisible();
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  await page.getByRole('menuitem', { name: /はじめから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();

  const start = page.getByRole('button', { name: 'はじめる' });
  await start.tap();
  const opening = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  const art = opening.locator('.nq-cutscene-stage');
  await expect(art).toBeVisible({ timeout: 30_000 });
  await expect(art).toHaveAttribute('data-rendered', 'true');
  await opening.getByRole('button', { name: 'オート ON' }).tap();
  await opening.getByRole('button', { name: 'つぎの せりふへ' }).tap();
  await page.screenshot({ path: info.outputPath('aomori-opening-landscape.png') });
  await opening.getByRole('button', { name: 'スキップ' }).tap();
  const name = page.getByRole('textbox', { name: 'なまえ' });
  await expect(name).toBeVisible();
  const field = page.locator('#game-root canvas');
  await expect(field).toHaveAttribute('data-input-ready', 'false');
  await expect(field).toHaveCSS('visibility', 'hidden');
  await expect(page.locator('.nq-fhud')).toBeHidden();
  const view = page.locator('#aomori-field-3d');
  await expect(view).toHaveAttribute('data-view', '0', { timeout: 45_000 });
  await expect(view).toHaveAttribute('data-field-tile', (await field.getAttribute('data-player-tile'))!);
  await expect(view).toBeVisible();
  await expect(page.locator('.nq-story-name')).toHaveCSS('background-image', 'none');
  expect(await page.evaluate(() => window.__nq.textures.exists('overworld-view'))).toBe(false);
  expect(oldGround).toEqual([]);
  await page.screenshot({ path: info.outputPath('aomori-name-landscape.png') });
  await name.fill('ハル');
  await page.getByRole('button', { name: 'これで けってい' }).tap();
  await opening.getByRole('button', { name: 'スキップ' }).tap();
  const guidance = page.getByRole('dialog', { name: 'かいわ' });
  await expect(guidance).toBeVisible();
  await expect(page.locator('#aomori-field-3d')).toBeVisible();
  for (let step = 0; step < 8 && (await guidance.isVisible()); step += 1) await guidance.tap();
  await expect(field).toHaveAttribute('data-input-ready', 'true');
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => window.__nq.scene.isActive('Battle'), undefined, { timeout: 20_000 });
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  // 初戦の3D描画と登場演出は、フィールドでの遭遇後に始まる。
  await expect(page.locator('.nq-orchard-field[data-enemy="aomori-ringoron"] canvas')).toBeVisible();
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.nq-box-text')).toContainText('リンゴロン');
  await page.locator('.nq-box').tap();
  await page.locator('.nq-cmd[data-cmd="skill"]').tap();
  await expect(page.locator('[data-skill]:not(.nq-opt-off)').first()).toBeVisible();
  await page.screenshot({ path: info.outputPath('aomori-first-battle-landscape.png') });
});

test('横画面の戦闘で技ごとのMPを表示しタップできる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/?debug=battle&resetSaves=1');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').tap();
  await page.locator('.nq-cmd[data-cmd="skill"]').tap();
  const skill = page.locator('[data-skill]:not(.nq-opt-off)').first();
  await expect(skill.locator('.nq-opt-mp')).toHaveText(/MP \d+\/\d+/);
  // Wait for the menu's pop-in transform before comparing separate bounding boxes.
  await expect(page.locator('.nq-menu-skill')).toHaveCSS('transform', 'none');
  const row = (await skill.boundingBox())!;
  const mp = (await skill.locator('.nq-opt-mp').boundingBox())!;
  expect(mp.x + mp.width).toBeLessThanOrEqual(row.x + row.width + 1);
  await page.screenshot({ path: info.outputPath('skill-mp-landscape.png') });
  await skill.tap();
  await expect(page.locator('.nq-bq')).toBeVisible();
});

test('初戦後にカナエの声を追うと、カグラビがねぶたのぬし戦に参加する', async ({ page }, info) => {
  test.setTimeout(150_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.counters['story.aomori.first-wild'] = 2;
  state.progress.position = { x: 71 * 16, y: 58 * 16 };
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  const canvas = page.locator('canvas[data-player-tile]');
  await expect(canvas).toHaveAttribute('data-player-tile', '71,58');
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  await expect(page.getByText('こえの ほうへ いこう', { exact: true })).toBeVisible();
  const dialogue = page.getByRole('dialog', { name: 'かいわ' });
  await page.keyboard.down('ArrowUp');
  await expect(dialogue).toBeVisible();
  await page.keyboard.up('ArrowUp');
  const yes = page.getByRole('menuitem', { name: 'はい' });
  for (let step = 0; step < 5 && !(await yes.isVisible()); step += 1) await dialogue.tap();
  await expect(yes).toBeVisible();
  await yes.tap();
  await expect(page.locator('.nq-box-text')).toContainText('ネブタムシャ', { timeout: 20_000 });
  await expect(page.locator('.nq-box-next')).toBeVisible();
  await page.locator('.nq-box').tap();
  await expect(page.getByRole('meter', { name: 'カグラビ HP' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('kagurabi-rescue-landscape.png') });
});

test('三内丸山の救援戦でコダマルが必ず助け、カグラビが戦場に戻る', async ({ page }, info) => {
  test.setTimeout(150_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.counters['story.aomori.first-wild'] = 2;
  state.progress.counters['story.aomori.kagurabi'] = 2;
  state.progress.eventsDone.push('regionboss.aomori.nebuta');
  state.progress.position = { x: 46 * 16, y: 69 * 16 };
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  const canvas = page.locator('canvas[data-player-tile]');
  await expect(canvas).toHaveAttribute('data-input-ready', 'true', { timeout: 35_000 });
  const dialogue = page.getByRole('dialog', { name: 'かいわ' });
  await page.keyboard.down('ArrowUp');
  await expect(dialogue).toBeVisible();
  await page.keyboard.up('ArrowUp');
  const yes = page.getByRole('menuitem', { name: 'はい' });
  for (let step = 0; step < 8 && !(await yes.isVisible()); step += 1) await dialogue.tap();
  await yes.tap();
  const next = page.locator('.nq-box-next');
  await expect(next).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('.nq-box-text')).toContainText('リンゴロン');
  await page.locator('.nq-box').tap();
  await expect(page.locator('.nq-box-text')).toContainText('コダマル');
  await expect(next).toBeVisible();
  const field = page.locator('.nq-orchard-field');
  await expect(field).toHaveAttribute('data-guard', 'iwate-kodamaru');
  await expect(field.locator('canvas')).toBeVisible();
  await page.screenshot({ path: info.outputPath('sannai-kodamaru-guard-landscape.png') });
  await page.locator('.nq-box').tap();
  await expect(page.getByRole('meter', { name: 'カグラビ HP' })).toBeVisible();
  await expect(field).not.toHaveAttribute('data-guard', 'iwate-kodamaru');
});

test('青森のねぶた広場で最後の祭りを見届ける', async ({ page }, info) => {
  test.setTimeout(240_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = chooseStoryCompanion(createNewGame({ name: 'ハル', grade: 1 }), 'iwate-kodamaru');
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.counters['story.aomori.first-wild'] = 2;
  state.progress.counters['story.aomori.izumiko'] = 1;
  state.progress.counters['story.aomori.riku'] = 2;
  state.progress.eventsDone.push(
    'regionboss.aomori.nebuta',
    'regionboss.aomori.oma',
    'story.aomori.final-battle',
  );
  state.progress.counters['visit:aomori-town'] = 1;
  state.progress.counters['story.town.aomori'] = 1;

  state.progress.currentMap = 'aomori-town';
  state.progress.position = { x: 25 * 16, y: 32 * 16 };
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  const canvas = page.locator('canvas[data-player-tile]');
  await expect(canvas).toHaveAttribute('data-input-ready', 'true', { timeout: 35_000 });
  await expect(canvas).toHaveAttribute('data-player-tile', '25,32');
  await page.locator('.nq-context-action').tap({ timeout: 15_000 });
  const dialogue = page.getByRole('dialog', { name: 'かいわ' });
  const illustration = dialogue.locator('.nq-dlg-stage');
  await expect(illustration).toBeVisible();
  if ((await dialogue.locator('.nq-dlg-text').getAttribute('aria-live')) === 'off') await dialogue.tap();
  await expect(dialogue).toContainText(/たいこがなったら/);
  await expect(illustration).toHaveAttribute('data-shot', 'aomori/184/iwate-kodamaru');
  await expect(illustration).toHaveAttribute('data-rendered', 'true');
  const art = (await illustration.boundingBox())!;
  const speaker = (await dialogue.locator('.nq-dlg-name').boundingBox())!;
  const speech = (await dialogue.locator('.nq-dlg-box').boundingBox())!;
  expect(art.y + art.height).toBeLessThanOrEqual(speaker.y);
  expect(speaker.y + speaker.height).toBeLessThanOrEqual(speech.y);
  await page.screenshot({ path: info.outputPath('aomori-nebuta-ending-landscape.png') });
  const scenes = new Set<string>();
  for (let step = 0; step < 40 && (await dialogue.isVisible()); step++) {
    if (await illustration.isVisible()) scenes.add((await illustration.getAttribute('data-shot')) ?? '');
    await dialogue.tap();
  }
  await expect(dialogue).toBeHidden();
  expect([...scenes]).toEqual([
    'aomori/184/iwate-kodamaru',
    'aomori/89/iwate-kodamaru',
    'aomori/90/iwate-kodamaru',
  ]);
});

test('広場でカグラビを相棒に選ぶと、イズミコを連れたリクがすぐ挑む', async ({ page }) => {
  test.setTimeout(90_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.counters['story.aomori.first-wild'] = 2;
  state.progress.counters['story.aomori.izumiko'] = 1;
  state.progress.eventsDone.push(
    'regionboss.aomori.nebuta',
    'regionboss.aomori.sannai',
    'regionboss.aomori.tsugaru',
  );
  state.progress.position = { x: 43 * 16, y: 76 * 16 };
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  const canvas = page.locator('canvas[data-player-tile]');
  await expect(canvas).toHaveAttribute('data-player-tile', '43,76', { timeout: 35_000 });
  const dialogue = page.getByRole('dialog', { name: 'かいわ' });
  await page.keyboard.down('ArrowDown');
  await expect(dialogue).toBeVisible();
  await page.keyboard.up('ArrowDown');
  const choice = page.locator('.nq-story-choice');
  for (let step = 0; step < 14 && !(await choice.isVisible()); step++) await dialogue.tap();
  await choice.getByRole('button', { name: /カグラビ/ }).tap();
  await choice.locator('.nq-story-choice-actions button').last().tap();
  await expect(dialogue).toBeVisible();
  for (let step = 0; step < 10 && (await dialogue.isVisible()); step++) await dialogue.tap();
  // 戦闘への切り替えと一文字ずつの表示が終わってから、相手の名前を確認する。
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.nq-box-text')).toContainText('イズミコ');
});

test('愛知のとこやの会話をタップで進めて限定の髪型と髪色だけを変更できる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.player.gold = 2 * 30;
  Object.assign(state.player.appearance, { eyes: 2, eyeColor: 1, faceShape: 2, skin: 5, cloth: 7 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.counters['visit:aichi-town'] = 1;
  state.progress.counters['dev:all'] = 1;
  state.progress.counters['story.town.aichi'] = 1;
  state.progress.currentIsland = 'tokai';
  state.progress.fieldSnapshot.facing = 'up';
  state.progress.currentArea = 'aichi';
  state.progress.currentMap = 'aichi-town';
  state.progress.position = { x: 39 * 16, y: 18 * 16 };
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-player-tile', '39,18');
  const cachedLook = await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as { heroSheet(): string };
    const key = scene.heroSheet();
    const createElement = document.createElement;
    let canvases = 0;
    document.createElement = new Proxy(createElement, {
      apply(target, receiver, args) {
        if (args[0] === 'canvas') canvases++;
        return Reflect.apply(target, receiver, args);
      },
    });
    try {
      const cachedKey = scene.heroSheet();
      return { sameKey: cachedKey === key, canvases };
    } finally {
      document.createElement = createElement;
    }
  });
  expect(cachedLook).toEqual({ sameKey: true, canvases: 0 });
  await page.getByRole('button', { name: 'はなす', exact: true }).tap();

  const dialogue = page.getByRole('dialog', { name: 'かいわ' });
  const line = dialogue.locator('.nq-dlg-text');
  for (const expected of [/かみがた.*竹島/, /うかぶ.*(?:島|しま)/, /どんな かみがた/]) {
    await expect(line).toHaveAttribute('aria-live', 'polite');
    await expect(line).toContainText(expected);
    if (expected.source.includes('竹島'))
      await page.screenshot({ path: info.outputPath('aichi-barber.png') });
    await line.tap();
  }
  const barber = page.locator('.nq-barber');
  await expect(barber).toBeVisible();
  const choices = barber.locator('.nq-barber-choice');
  await expect(choices).toHaveCount(20);
  const groups = barber.locator('.nq-barber-options');
  await expect(groups).toHaveCount(2);
  await expect(groups.first().locator('.nq-barber-choice')).toHaveCount(12);
  await expect(groups.last().locator('.nq-barber-choice')).toHaveCount(8);
  const exclusive = barber.locator('.nq-barber-choice[aria-describedby="nq-barber-exclusive"]');
  await expect(exclusive).toHaveCount(8);
  const balance = await barber.locator('.nq-town-gold').innerText();
  await choices.first().evaluate((first: HTMLButtonElement) => {
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }));
  });
  await expect(choices.nth(1)).toHaveAttribute('aria-current', 'true');
  await expect(choices.nth(1)).toBeFocused();
  await expect(barber.locator('.nq-town-gold')).toHaveText(balance);
  await choices.first().tap();
  await expect(choices.first()).toHaveAttribute('aria-current', 'true');
  const preview = barber.locator('.nq-haru-preview canvas[data-hair-style]');
  for (const choice of await exclusive.all()) {
    await choice.tap();
    await expect(choice).toHaveAttribute('aria-current', 'true');
    await expect(barber.locator('.nq-town-gold')).toHaveText(balance);
  }
  const appearance = { ...state.player.appearance };
  let gold = state.player.gold;
  for (const [name, part, index] of [
    ['かみがた：ウェーブ', 'hairStyle', 7],
    ['かみの いろ：ミント', 'hair', 10],
  ] as const) {
    const option = barber.getByRole('button', { name, exact: true });
    const before = await barber.locator('.nq-town-gold').innerText();
    await option.tap();
    await expect(option).toHaveAttribute('aria-current', 'true');
    await expect(option).toHaveAttribute('aria-pressed', 'false');
    await expect(barber.locator('.nq-town-gold')).toHaveText(before);
    await expect(barber.getByRole('img', { name: 'しゅじんこうの みため' })).toBeVisible();
    if (part === 'hairStyle') {
      await expect(preview).toHaveAttribute('data-hair-style', '7');
      await expect(preview).toBeVisible();
      await expect(barber.locator('img.nq-haru-cut')).toHaveCount(8);
      await page.screenshot({ path: info.outputPath('barber-wave.png') });
    }
    await barber.locator('.nq-barber-apply').tap();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(barber.locator('.nq-town-gold')).not.toHaveText(before);
    appearance[part] = index;
    gold -= 30;
    const player = await page.evaluate(() => window.__nq.registry.get('game').player);
    expect(player.appearance).toEqual(appearance);
    expect(player.gold).toBe(gold);
  }
  await page.screenshot({ path: info.outputPath('barber-all-options.png') });
});

for (const control of ['stick', 'dpad'] as const) {
  test(`りんごの町で ${control} の短いタップは旋回後も1歩ずつ進む`, async ({ page }, info) => {
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: size.height, height: size.width });
    const state = createNewGame({ name: 'ハル', grade: 1 });
    state.settings.movementControl = control;
    state.progress.currentMap = 'aomori-town';
    state.progress.position = { x: 13 * 16, y: 20 * 16 };
    state.progress.fieldSnapshot.facing = 'up';
    state.progress.eventsDone.push('regionboss.aomori.nebuta', 'tutorial.battle-basics');
    Object.assign(state.progress.counters, {
      'story.prologue': 1,
      'story.hero-identity': 1,
      'story.aomori.first-wild': 2,
      'story.town.aomori': 1,
      'story.musubi-dama.guide': 1,
      'story.musubi-dama.complete': 1,
      'visit:aomori-town': 1,
    });
    await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
      times: 1,
    });
    await page.goto('/');
    await seedFirstSaveSlot(page, state);
    await page.getByRole('menuitem', { name: /つづきから/ }).tap();
    await page.getByRole('button', { name: /スロット 1/ }).tap();
    const field = page.locator('canvas[data-player-tile]');
    await expect(field).toHaveAttribute('data-player-tile', '13,20');
    await expect(field).toHaveAttribute('data-input-ready', 'true');
    const tap = async (dir: 'up' | 'right') => {
      if (control === 'dpad') return page.locator('.nq-direction-pad-' + dir).tap();
      const stick = page.locator('.nq-fhud .nq-virtual-stick');
      await expect(stick).toBeVisible();
      const box = (await stick.boundingBox())!;
      await page.touchscreen.tap(
        box.x + box.width * (dir === 'right' ? 0.8 : 0.5),
        box.y + box.height * (dir === 'up' ? 0.2 : 0.5),
      );
    };
    await tap('up');
    await expect(field).toHaveAttribute('data-player-tile', '13,19');
    await tap('right');
    await expect(field).toHaveAttribute('data-player-tile', '14,19');
    await page.screenshot({ path: info.outputPath(`apple-town-${control}-tap.png`) });
  });
}
