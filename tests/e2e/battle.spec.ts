import { expect, test, type Page } from '@playwright/test';
import type { RegionBoss } from '../../src/scenes/overworld/sceneTypes';
import { advanceQuestionFeedback } from './helpers/questionReview';

/**
 * docs/02 Step 6 の E2E（ターン制バトル）：デバッグ URL で強制エンカウント。
 * 1 ターンに 主人公 → オトモ → てき が 1 回ずつ 動く。
 * 問題の中身には なるべく依存しない。現行の「わざ」は問題に回答して発動する。
 */
async function start(page: Page, lv: number, forceRecruit = false): Promise<void> {
  await page.goto(`/?debug=battle&enemy=aomori-ringoron&lv=${lv}${forceRecruit ? '&recruit=1' : ''}`);
  // 登場メッセージ（タップ待ち）→ コマンド。1 文字ずつ出し終わって ▼ が出てからタップする
  await expect(page.locator('.nq-box-text')).toContainText('リンゴロン', { timeout: 60_000 });
  await expect(page.locator('.nq-bottom-command-slot')).toHaveCount(0);
  await expect(page.locator('.nq-bottom-rail')).toHaveCount(0);
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 10_000 });
  await page.locator('.nq-box').click();
  await expect(page.locator('.nq-bottom-rail')).toBeVisible();
  await expect(page.locator('.nq-bottom-command-slot')).toBeVisible();
}

test('使えない道具と交代の理由を、コマンドを閉じずに読める', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page, 1);
  await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle') as unknown as {
      state: { ally: { items: Record<string, number> } };
      showCommands(): void;
    };
    battle.state.ally.items = {};
    battle.showCommands();
  });
  const commands = page.locator('.nq-cmdwin');
  const status = page
    .getByRole('status')
    .filter({ hasText: /どうぐが ないよ|いれかえられる なかまが いないよ/ });
  await expect(status).toHaveCount(0);
  for (const [command, reason] of [
    ['item', 'どうぐが ないよ'],
    ['swap', 'いれかえられる なかまが いないよ'],
  ] as const) {
    const button = commands.locator(`[data-cmd="${command}"]`);
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await button.focus();
    await page.keyboard.press('z');
    await expect(status).toHaveText(reason);
    await expect(button).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(status).toHaveCount(0);
  }
  await commands.locator('[data-cmd="skill"]').click();
  await expect(page.locator('.nq-menu-skill')).toBeVisible();
});

test('戦闘メッセージの自動送りはタブの復帰まで待つ', async ({ page }) => {
  await page.clock.install();
  await start(page, 1);
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Battle') as unknown as {
      say(text: string, mode: 'auto'): Promise<void>;
    };
    void scene.say('じどうで すすむ', 'auto').then(() => {
      document.body.dataset.battleMessageAdvanced = 'true';
    });
  });
  const message = page.locator('.nq-box-text');
  await expect(message).toContainText('じどうで すすむ');
  await expect(page.locator('.nq-party')).toHaveCount(0);
  const [stage, box] = await Promise.all([
    page.locator('.nq-battle').boundingBox(),
    page.locator('.nq-box').boundingBox(),
  ]);
  expect(box!.x - stage!.x).toBeCloseTo(stage!.x + stage!.width - box!.x - box!.width, 0);
  expect(box!.width).toBeCloseTo((stage!.width * (960 - 2 * 166)) / 960, 0);
  const visibility = (state: 'hidden' | 'visible') =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);
  await visibility('hidden');
  await page.clock.runFor(2_000);
  await expect(message).toContainText('じどうで すすむ');
  await expect(page.locator('body')).not.toHaveAttribute('data-battle-message-advanced', 'true');
  await visibility('visible');
  await page.clock.runFor(1_200);
  await expect(page.locator('body')).toHaveAttribute('data-battle-message-advanced', 'true');
});

/** 単元には複数の問題形式が混ざり得るため、表示された形式に依存せず1回答する。 */
async function answerCurrentQuestion(page: Page): Promise<void> {
  const ready = page
    .locator('.nq-choice, .nq-q-input input, .nq-map-tap, .nq-nb-submit, .nq-pw-card, .nq-sort-submit')
    .first();
  await expect(ready).toBeVisible({ timeout: 20_000 });
  if (await page.locator('.nq-choice').first().isVisible()) {
    await expect(page.locator('.nq-choice').first()).toHaveAttribute(
      'aria-describedby',
      'nq-question-prompt',
    );
    await expect(page.locator('.nq-choice').first()).toHaveAttribute('aria-keyshortcuts', '1');
    await page.locator('.nq-choice').first().click();
    await advanceQuestionFeedback(page);
    return;
  }
  if (await page.locator('.nq-q-input input').first().isVisible()) {
    const inputs = page.locator('.nq-q-input input');
    const describedBy = await inputs.first().getAttribute('aria-describedby');
    expect(describedBy).toMatch(/^nq-question-(?:prompt|template)$/);
    await expect(page.locator(`#${describedBy}`)).toBeVisible();
    for (let index = 0; index < (await inputs.count()); index += 1) await inputs.nth(index).fill('0');
    await page.getByRole('button', { name: 'こたえる' }).click();
    await advanceQuestionFeedback(page);
    return;
  }
  if (await page.locator('.nq-nb-submit').isVisible()) {
    await page.locator('.nq-nb-submit').click();
    return;
  }
  if (await page.locator('.nq-pw-card').first().isVisible()) {
    const cards = page.locator('.nq-pw-card');
    for (
      let index = 0;
      index < (await cards.count()) && (await page.locator('.nq-bq').isVisible());
      index += 1
    )
      await cards
        .nth(index)
        .click()
        .catch(() => undefined);
    return;
  }
  if (await page.locator('.nq-sort-submit').isVisible()) {
    await page.locator('.nq-sort-submit').click();
    return;
  }
  await page.locator('.nq-map-tap').press('Enter');
  await advanceQuestionFeedback(page);
}

async function fieldRuntime(page: Page): Promise<{
  active: boolean;
  paused: boolean;
  flowRunning: boolean;
  zoom: number;
  rotation: number;
}> {
  return page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
      fieldFlow: { isRunning: boolean };
    };
    const camera = scene.cameras.main as Phaser.Cameras.Scene2D.Camera & { rotation: number };
    return {
      active: game.scene.isActive('Overworld'),
      paused: game.scene.isPaused('Overworld'),
      flowRunning: scene.fieldFlow.isRunning,
      zoom: camera.zoom,
      rotation: camera.rotation,
    };
  });
}

async function nebutaFieldMarker(page: Page) {
  return page.evaluate(() => {
    const field = window.__nq.scene.getScene('Overworld') as Phaser.Scene & {
      regionBosses: Map<number, RegionBoss>;
    };
    const nebuta = [...field.regionBosses.values()].find(({ regionId }) => regionId === 'nebuta');
    const part = nebuta?.boss.parts[0] as Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | undefined;
    if (!part) return null;
    return {
      texture: part.texture.key,
      visible: part.active && part.visible,
      idle: 'anims' in part && part.anims.isPlaying ? part.anims.currentAnim?.key : null,
      position: [part.x, part.y],
    };
  });
}

async function useFirstAvailableSkill(page: Page): Promise<void> {
  await page.locator('.nq-cmd[data-cmd="skill"]').click({ timeout: 2_000 });
  const skill = page.locator('[data-skill]:not(.nq-opt-off)').first();
  await expect(skill).toBeVisible({ timeout: 10_000 });
  await skill.click();
  await answerCurrentQuestion(page);
}

test('バトル：報酬のあとに、キャラが動く仲間加入演出を別画面で表示する', async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await start(page, 1, true);
  // ゲームが保存したコマンド待ちの戦闘を、通常の「つづきから」で開き直す。
  let releaseBossSheet!: () => void;
  const bossSheetGate = new Promise<void>((resolve) => {
    releaseBossSheet = resolve;
  });
  let bossSheetRequests = 0;
  await page.route('**/aomori-nebuta-musha-v1.png', async (route) => {
    bossSheetRequests++;
    await bossSheetGate;
    await route.continue();
  });
  let markerPosition: number[] | undefined;
  try {
    await page.goto('/');
    await page.getByRole('menuitem', { name: 'つづきから' }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await expect(page.locator('.nq-box-text')).toContainText('リンゴロン', { timeout: 30_000 });
    await expect(page.locator('.nq-box-next')).toBeVisible();
    await page.locator('.nq-box').click();
    await expect(page.locator('.nq-cmd[data-cmd="skill"]')).toBeVisible();

    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline && !(await page.locator('.nq-result').isVisible())) {
      // 自分の ターンが 来たら わざを選んで1問答える。タップ待ちの 文は すすめる
      if (await page.locator('.nq-cmd[data-cmd="skill"]').isVisible())
        await useFirstAvailableSkill(page).catch(() => undefined);
      else if (await page.locator('.nq-box-next').isVisible())
        await page
          .locator('.nq-box')
          .click({ timeout: 1_000 })
          .catch(() => undefined);
      await page.waitForTimeout(250);
    }
    await expect(page.locator('.nq-result')).toBeVisible();
    const result = page.getByRole('dialog');
    await expect(result).toHaveAttribute('aria-modal', 'true');
    await expect(result.getByRole('button')).toBeFocused();

    await expect(page.locator('.nq-recruit-scene')).toHaveCount(0);
    await page.keyboard.press('Shift+Tab');
    await expect(result.getByRole('region', { name: 'てに いれた もの' })).toBeFocused();
    await page.keyboard.press('z');
    const recruit = page.locator('.nq-recruit-scene');
    await expect(recruit).toBeVisible();
    await expect(recruit).toHaveAttribute('aria-modal', 'true');
    await expect(recruit.getByRole('button').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(recruit.getByRole('button').nth(1)).toBeFocused();
    await expect(recruit.getByRole('button').nth(1)).toHaveClass(/nq-focus/);
    await page.keyboard.press('Shift+Tab');
    await expect(recruit.getByRole('button').first()).toHaveClass(/nq-focus/);
    await page.keyboard.press('ArrowRight');
    await expect(recruit.getByRole('button').nth(1)).toBeFocused();
    await expect(recruit).toContainText('リンゴロン');
    const monster = recruit.locator('.nq-recruit-stage img');
    await expect(monster).toBeVisible();
    expect(await monster.evaluate((node) => getComputedStyle(node).animationName)).toContain('recruit-hop');
    await page.screenshot({ path: testInfo.outputPath('recruit-offer.png'), fullPage: true });
    await page.keyboard.press('ArrowLeft');
    const accept = recruit.getByRole('button').first();
    await expect(accept).toBeFocused();
    // 見た目とフォーカスが更新される前に、次のキー入力が届く場合を再現する。
    await accept.evaluate((button) => {
      button.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
      );
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      const focused = document.activeElement;
      if (focused instanceof HTMLButtonElement && focused.dispatchEvent(enter)) focused.click();
    });
    await expect(page.locator('.nq-battle')).toHaveCount(0, { timeout: 10_000 });
    expect(await page.evaluate(() => window.__nq.registry.get('game').party.owned)).toHaveLength(0);
    await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 10_000 });
    await expect.poll(() => bossSheetRequests).toBeGreaterThan(0);
    // シート待ちでも、同じ場所にねぶた武者専用の静止ドット絵が出る。
    await expect
      .poll(() => nebutaFieldMarker(page))
      .toMatchObject({
        texture: 'mon.aomori-nebuta-musha',
        visible: true,
        idle: null,
      });
    markerPosition = (await nebutaFieldMarker(page))?.position;
  } finally {
    releaseBossSheet();
  }
  await expect
    .poll(() => nebutaFieldMarker(page), { timeout: 15_000 })
    .toEqual({
      texture: 'mon.animation.aomori-nebuta-musha.v1',
      visible: true,
      idle: 'mon.animation.aomori-nebuta-musha.v1.idle',
      position: markerPosition,
    });
  await expect
    .poll(() => fieldRuntime(page))
    .toEqual({
      active: true,
      paused: false,
      flowRunning: false,
      zoom: 3,
      rotation: 0,
    });

  // 背景タブで止まり得る fadeIn を focus 復帰時に除去できることも確認する。
  await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    game.scene.getScene('Overworld').cameras.main.fadeIn(10_000, 0, 0, 0);
    window.dispatchEvent(new Event('focus'));
  });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const game = (window as unknown as { __nq: Phaser.Game }).__nq;
        return game.scene.getScene('Overworld').cameras.main.fadeEffect.isRunning;
      }),
    )
    .toBe(false);
  expect(errors).toEqual([]);
});

test('バトル：敗北表示ではセーブ全体を複製せず、閉じてからゴールドを精算する', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, 8);
  const { clones, lost, before } = await page.evaluate(async () => {
    const game = window.__nq;
    const state = game.registry.get('game');
    const battle = game.scene.getScene('Battle') as Phaser.Scene & {
      state: { outcome: string };
      content: { settings: { defeatGoldLossRate: number } };
      checkpoint(phase: { kind: 'awaiting-result' }): Promise<void>;
      finish(): Promise<void>;
    };
    const before = 103;
    game.registry.set('game', { ...state, player: { ...state.player, gold: before } });
    battle.state.outcome = 'defeat';
    await battle.checkpoint({ kind: 'awaiting-result' });
    const saved = game.registry.get('game');
    const originalClone = window.structuredClone;
    let clones = 0;
    window.structuredClone = (value, options) => {
      if (value === saved) clones++;
      return originalClone(value, options);
    };
    try {
      void battle.finish();
    } finally {
      window.structuredClone = originalClone;
    }
    return { clones, lost: Math.floor(before * battle.content.settings.defeatGoldLossRate), before };
  });
  expect(clones).toBe(0);
  const result = page.locator('.nq-result-defeat');
  await expect(result).toContainText(String(lost));
  expect(await page.evaluate(() => window.__nq.registry.get('game').player.gold)).toBe(before);
  const close = result.getByRole('button');
  await expect(close).toBeFocused();
  // 段階的な拡大演出中はクリック位置が移動する。
  await expect(result).toHaveCSS('transform', 'none');
  await close.click();
  await expect(result).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('.nq-battle')).toHaveCount(0, { timeout: 20_000 });
  expect(await page.evaluate(() => window.__nq.registry.get('game').player.gold)).toBe(before - lost);
});

test('バトル：重複した敗北通知でも一度だけ再起動し、フィールド操作を解放する', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await start(page, 8);

  await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const overworld = game.scene.getScene('Overworld') as Phaser.Scene & {
      encounters: { active: { id: string } | null };
    };
    const encounterId = overworld.encounters.active?.id;
    if (!encounterId) throw new Error('active encounter がありません');
    const event = { encounterId, result: { outcome: 'defeat', goldLost: 0 } };
    const restart = overworld.scene.restart.bind(overworld.scene);
    let restarts = 0;
    overworld.scene.restart = (data) => {
      document.body.dataset.defeatRestarts = String(++restarts);
      return restart(data);
    };
    const state = game.registry.get('game');
    // Resume a journey after its opening. Otherwise the name prompt owns input on return.
    game.registry.set('game', {
      ...state,
      progress: { ...state.progress, counters: { ...state.progress.counters, 'story.prologue': 1 } },
      battle: { ...state.battle, active: null },
    });
    game.events.emit('battle:end', event);
    game.events.emit('battle:end', event);
  });

  await expect(page.locator('.nq-battle')).toHaveCount(0, { timeout: 20_000 });
  // The previous HUD can reappear before the new scene and its 3D field are ready.
  await expect(page.locator('body')).toHaveAttribute('data-defeat-restarts', '1', { timeout: 20_000 });
  const field = page.locator('#aomori-field-3d');
  await expect(field).toHaveAttribute('data-field-tile', /^\d+,\d+$/, { timeout: 45_000 });
  await expect(field).toBeVisible();
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 20_000,
  });
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-defeat-restarts', '1');
  await expect
    .poll(() => fieldRuntime(page))
    .toEqual({
      active: true,
      paused: false,
      flowRunning: false,
      zoom: 3,
      rotation: 0,
    });
  expect(errors).toEqual([]);
});

test('バトル：待機中は影の表示状態を書き直さず、移動と消失には追従する', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, 8);
  const measured = await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle') as Phaser.Scene & {
      shadows: Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Image>;
    };
    battle.update(0, 0);
    let calls = 0;
    const shadows = [...battle.shadows];
    const originals = shadows.map(([, shadow]) => {
      const setVisible = shadow.setVisible;
      shadow.setVisible = (visible) => {
        calls++;
        return setVisible.call(shadow, visible);
      };
      return setVisible;
    });
    const [sprite, shadow] = shadows[0]!;
    const { x, alpha } = sprite;
    try {
      for (let frame = 0; frame < 60; frame++) battle.update(0, 0);
      const unchanged = calls;
      sprite.x += 16;
      sprite.alpha = 0;
      battle.update(0, 0);
      const hiddenAndMoved = !shadow.visible && shadow.x === sprite.x;
      sprite.alpha = alpha;
      battle.update(0, 0);
      return {
        shadowCount: shadows.length,
        unchanged,
        transitions: calls - unchanged,
        hiddenAndMoved,
        visible: shadow.visible,
      };
    } finally {
      sprite.x = x;
      sprite.alpha = alpha;
      shadows.forEach(([, item], index) => {
        item.setVisible = originals[index]!;
      });
      battle.update(0, 0);
    }
  });
  expect(measured.shadowCount).toBeGreaterThanOrEqual(2);
  expect(measured).toMatchObject({ unchanged: 0, transitions: 2, hiddenAndMoved: true, visible: true });
});

test('バトル：ターン表示を出さず、こちらが動くと次のコマンド選択へ戻る', async ({ page }) => {
  test.setTimeout(60_000);
  // lv は敵レベル。初期パーティが1ターン耐え、敵も最初の一撃を耐える条件で完走を確認する。
  await start(page, 8);
  await expect(page.locator('.nq-turn-stage')).toHaveCount(0);
  await expect(page.locator('.nq-orchard-gauges')).toBeVisible();
  await expect(page.locator('.nq-cmd[data-cmd="skill"]')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('meter', { name: /リンゴロン HP/ })).toBeVisible();
  await expect(page.getByRole('meter', { name: /ハル HP/ })).toBeVisible();
  await useFirstAvailableSkill(page);
  // 敵は攻撃だけでなく防御も選ぶため、次のコマンド選択へ戻ることを確認する。
  const command = page.locator('.nq-cmd[data-cmd="skill"]');
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline && !(await command.isVisible())) {
    if (await page.locator('.nq-box-next').isVisible())
      await page
        .locator('.nq-box')
        .click({ timeout: 1_000 })
        .catch(() => undefined);
    await page.waitForTimeout(100);
  }
  await expect(command).toBeVisible();
});

test('バトル：左右の操作枠とモデルに追従するHP表示がステージに収まる', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, 8);
  const [rail, foe, commandSlot, gauge, party, heroHp, foeHp] = await Promise.all([
    page.locator('.nq-bottom-rail').boundingBox(),
    page.locator('.orchard-plates .status.enemy').boundingBox(),
    page.locator('.nq-bottom-command-slot').boundingBox(),
    page.locator('[data-charge-toggle]').boundingBox(),
    page.locator('.orchard-plates .status.player').boundingBox(),
    page.locator('.orchard-plates .player').getByRole('meter').boundingBox(),
    page.locator('.orchard-plates .enemy').getByRole('meter').boundingBox(),
  ]);

  expect(rail).not.toBeNull();
  expect(foe).not.toBeNull();
  expect(commandSlot).not.toBeNull();
  expect(gauge).not.toBeNull();
  expect(party).not.toBeNull();
  expect(heroHp).not.toBeNull();
  await expect(page.locator('.nq-bottom-rail')).toBeVisible();
  await expect(page.locator('.nq-bottom-rail .nq-win')).toHaveCount(0);
  await expect(page.locator('.nq-box')).toHaveCount(0);
  await expect(page.locator('.nq-foe-row')).toHaveCount(0);
  await expect(page.locator('.orchard-plates').getByRole('meter')).toHaveCount(2);
  await expect(page.locator('.nq-foe-hp')).toBeHidden();
  await expect(page.locator('.nq-ally-hp')).toBeHidden();
  expect(foe!.width).toBeCloseTo(party!.width, 0);
  expect(foeHp!.width).toBeCloseTo(heroHp!.width, 0);
  expect(foeHp!.height).toBeCloseTo(heroHp!.height, 0);
  expect(commandSlot!.width).toBeLessThanOrEqual(190);
  expect(party!.width).toBeLessThanOrEqual(260);
  expect(commandSlot!.x - rail!.x).toBeCloseTo(18, 0);
  expect(rail!.x + rail!.width - gauge!.x - gauge!.width).toBeCloseTo(18, 0);
  expect(commandSlot!.y + commandSlot!.height).toBeCloseTo(gauge!.y + gauge!.height, 0);
  expect(gauge!.x).toBeGreaterThan(commandSlot!.x + commandSlot!.width);
  expect(party!.x).toBeGreaterThanOrEqual(rail!.x);
  expect(party!.x + party!.width).toBeLessThan(foe!.x);
  expect(foe!.x + foe!.width).toBeLessThanOrEqual(rail!.x + rail!.width);
  await expect(page.locator('.nq-ally-hero .nq-sgauge')).toHaveCount(0);
  await expect(page.locator('[data-charge-toggle]')).toHaveAccessibleDescription(
    /こくご 0\/100、さんすう 0\/100/,
  );

  // 技一覧は左下に収め、主人公のHPと右下のチャージ操作を残す。
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  await expect(page.locator('.nq-menu')).toHaveCSS('transform', 'none');
  const [menu, partyWhileMenu] = await Promise.all([
    page.locator('.nq-menu').boundingBox(),
    page.locator('.orchard-plates .status.player').boundingBox(),
  ]);
  expect(menu).not.toBeNull();
  expect(partyWhileMenu).not.toBeNull();
  expect(menu!.height).toBeLessThanOrEqual(216);
  expect(menu!.x + menu!.width).toBeLessThan(gauge!.x);
  expect(partyWhileMenu!.width).toBeCloseTo(party!.width, 0);
  await expect(page.locator('.nq-menu .nq-chip')).toHaveCount(0);
  await expect(page.locator('.nq-menu [data-skill] .nq-cur')).toHaveCount(0);
  await expect(page.locator('.nq-menu .nq-opt-side')).toHaveCount(0);
  await expect(page.locator('.nq-menu-skill .nq-menu-head')).toHaveCount(0);
  const firstSkillBox = await page.locator('.nq-menu-skill .nq-opt').first().boundingBox();
  await expect(page.locator('.nq-menu-foot-skill')).toHaveCount(0);
  await page.keyboard.press('q');
  const skillListBox = await page.locator('.nq-menu-skill .nq-menu-grid').boundingBox();
  const skillDetailBox = await page.locator('.nq-menu-foot-skill').boundingBox();
  expect(firstSkillBox!.height).toBe(48);
  expect(skillDetailBox!.x).toBeGreaterThan(skillListBox!.x + skillListBox!.width);
  expect(skillDetailBox!.height).toBeLessThanOrEqual(208);
  const chargeBox = await page.locator('[data-charge-toggle]').boundingBox();
  expect(skillDetailBox!.x + skillDetailBox!.width).toBeLessThan(chargeBox!.x);
  for (const skill of await page.locator('.nq-menu-skill .nq-opt').all()) {
    expect(await skill.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  }

  // 技一覧の外側を押すと、専用の「もどる」見出しなしでコマンド選択へ戻る。
  await page.locator('.nq-menu-dismiss').click({ position: { x: 940, y: 24 } });
  await expect(page.locator('.nq-menu-skill')).toHaveCount(0);
  await expect(page.locator('.nq-cmd[data-cmd="skill"]')).toBeVisible();
});

test('バトル：ボスのHP枠は敵に追従し、会話枠と重ならない', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/?debug=battle&enemy=aomori-midboss-nebuta-taisho&lv=5');
  await expect(page.locator('.nq-panel-boss .nq-boss-tag')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.orchard-plates .status.enemy')).toBeVisible();
  await expect(page.locator('.nq-box')).toBeVisible();

  const [panel, message] = await Promise.all([
    page.locator('.orchard-plates .status.enemy').boundingBox(),
    page.locator('.nq-box').boundingBox(),
  ]);

  expect(panel).not.toBeNull();
  expect(message).not.toBeNull();
  const stage = await page.locator('.nq-battle').boundingBox();
  expect(panel!.x).toBeGreaterThan(stage!.x + stage!.width / 2);
  expect(panel!.x + panel!.width).toBeLessThanOrEqual(stage!.x + stage!.width);
  expect(message!.y - (panel!.y + panel!.height)).toBeGreaterThanOrEqual(8);
  await expect(page.locator('.nq-box-next')).toBeVisible();
  await page.locator('.nq-box').click();
  const foeHp = await page.locator('.orchard-plates .enemy').getByRole('meter').boundingBox();
  const heroHp = await page.locator('.orchard-plates .player').getByRole('meter').boundingBox();
  expect(foeHp!.width).toBeCloseTo(heroHp!.width, 0);
  expect(foeHp!.height).toBeCloseTo(heroHp!.height, 0);
  const gauge = await page.locator('.orchard-plates .enemy .stats').evaluate((row) => {
    const bar = row.querySelector<HTMLElement>('[role="meter"]')!;
    return {
      rowWidth: row.clientWidth,
      barWidth: bar.offsetWidth,
      trackWidth: bar.clientWidth,
      fillWidth: (bar.firstElementChild as HTMLElement).offsetWidth,
    };
  });
  expect(gauge.barWidth).toBe(gauge.rowWidth);
  expect(gauge.fillWidth).toBe(gauge.trackWidth);
});

test('バトル：矢印で選んだコマンドへ実フォーカスが追従する', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, 8);
  const skill = page.locator('.nq-cmd[data-cmd="skill"]');
  const item = page.locator('.nq-cmd[data-cmd="item"]');
  await expect(page.getByRole('menu', { name: 'コマンド' })).toBeVisible();
  await expect(page.locator('.nq-cmd[data-cmd="swap"] .nq-off')).toHaveCSS('color', 'rgb(191, 206, 217)');
  await expect(skill).toBeFocused({ timeout: 10_000 });
  await page.keyboard.press('ArrowRight');
  await expect(item).toBeFocused();
  await expect(item).toHaveClass(/nq-focus/);
  await expect(item).toHaveAttribute('aria-current', 'true');
});

test('バトル：戻るキーを押し直すまで技一覧が閉じない', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, 8);
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  const skills = page.locator('#nq-battle-skills');
  const details = page.locator('#nq-skill-details');
  await expect(skills).toBeVisible();
  const detailsToggle = page.locator('.nq-skill-details-toggle');
  // 一覧を開いた時と詳細を開いた時に、選択中のわざへフォーカスが移る。
  const selectedSkill = skills.locator('[data-skill][aria-current="true"]');
  await expect(selectedSkill).toBeFocused();
  await detailsToggle.press('z');
  await expect(details).toBeVisible();
  await expect(selectedSkill).toBeFocused();
  await detailsToggle.press('z');
  await expect(details).toHaveCount(0);
  await expect(page.locator('.nq-bq')).toHaveCount(0);
  await page.keyboard.press('q');
  await expect(details).toBeVisible();

  await page.keyboard.down('Escape');
  await expect(details).toHaveCount(0);
  await expect(skills).toBeVisible();
  await page.keyboard.down('Escape');
  await page.keyboard.up('Escape');
  await expect(skills).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(skills).toHaveCount(0);
  await expect(page.getByRole('menu', { name: 'コマンド' })).toBeVisible();
});

test('バトル：使えない必殺技も理由を読める明るさで表示する', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, 8);
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  const chargeToggle = page.locator('[data-charge-toggle]');
  await chargeToggle.press('z');
  await expect(chargeToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.nq-bq')).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'チャージわざ' })).toBeVisible();
  const unavailable = page.locator('[data-skill].nq-opt-off').first();
  await expect(unavailable).toBeVisible();
  // Focus another charge row to check the first row's idle disabled color.
  await page.locator('[data-skill]').last().hover();
  await expect(unavailable).toHaveAttribute('aria-disabled', 'true');
  await expect(unavailable).toHaveCSS('color', 'rgb(163, 170, 187)');
  await expect(unavailable.locator('.nq-opt-cost')).toHaveAttribute('aria-label', /^ひつようゲージ \d+$/);
  await expect(unavailable.locator('.nq-opt-cost-value')).toHaveText(/^\d+$/);
  await expect(unavailable.locator('.nq-opt-cost')).toHaveCSS('color', 'rgb(255, 210, 138)');
  await expect(unavailable.locator('.nq-opt-cost')).toHaveCSS('white-space', 'nowrap');
});

test('バトル：必殺技を えらぶと 問題が出て、答えると採点されてターンが進む', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    window.__musicAudio = [];
    window.Audio = new Proxy(window.Audio, {
      construct(target, args: [string?]) {
        const audio = new target(args[0]);
        window.__musicAudio.push(audio);
        return audio;
      },
    });
  });
  await start(page, 1);
  await page.locator('.nq-cmd[data-cmd="skill"]').focus();
  await page.keyboard.down('z');
  const skill = page.locator('[data-skill="sk-kazoe-giri"]');
  await expect(skill).toBeVisible();
  await skill.focus();
  await page.keyboard.down('z');
  await expect(skill).toBeVisible();
  await expect(page.locator('.nq-bq')).toHaveCount(0);
  await page.keyboard.up('z');
  await page.keyboard.press('z');
  const question = page.locator('.nq-bq');
  await expect(question).toBeVisible({ timeout: 20_000 });
  await expect(question).toHaveAttribute('aria-modal', 'true');
  expect(await question.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await answerCurrentQuestion(page);
  const savedPhase = await page.waitForFunction(() => {
    if (!document.querySelector('.nq-band-perfect, .nq-band-good, .nq-band-weak, .nq-band-miss')) {
      return null;
    }
    return window.__nq.registry.get('game').battle.active?.phase ?? null;
  });
  expect(await savedPhase.jsonValue()).toMatchObject({
    kind: 'resolved-command',
    command: { kind: 'skill', skillId: 'sk-kazoe-giri', result: { score: expect.any(Number) } },
  });
  // 問題を閉じて、メッセージ送りを含めてターンまたは決着まで進むことを確認する。
  // ゲージ加算量は、乱数や問題形式に依存しない core のユニットテストで検証する。
  await expect(page.locator('.nq-bq')).toHaveCount(0, { timeout: 10_000 });
  await expect
    .poll(
      async () => {
        // Winning can queue several reward messages; tap also completes the current typewriter text.
        if (await page.locator('.nq-box').isVisible())
          await page
            .locator('.nq-box')
            .click({ timeout: 1_000 })
            .catch(() => undefined);
        return (
          (await page.locator('.nq-cmd[data-cmd="skill"]').isVisible()) ||
          (await page.locator('.nq-result').isVisible())
        );
      },
      { timeout: 45_000, intervals: [250] },
    )
    .toBe(true);
  if (await page.locator('.nq-cmd[data-cmd="skill"]').isVisible()) {
    await expect
      .poll(() =>
        page.evaluate(() => {
          const audio = window.__musicAudio.find((a) => a.src.endsWith('/battle-theme.mp3'));
          return !!audio && !audio.paused && audio.volume === 0.6 && audio.currentTime > 0;
        }),
      )
      .toBe(true);
  }
});
