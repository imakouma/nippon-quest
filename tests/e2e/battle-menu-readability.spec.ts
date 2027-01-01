import { expect, test, type Page } from '@playwright/test';
import type Phaser from 'phaser';
import type { BattleEvent, BattleState } from '../../src/core/battle/types';
import type { ContentIndex } from '../../src/core/content/loader';

type MenuBattle = Phaser.Scene & {
  state: BattleState;
  content: ContentIndex;
  syncViews(): void;
  showCommands(): void;
};

async function start(page: Page) {
  await page.goto('/?debug=battle');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').click();
  await expect(page.locator('[data-cmd="skill"]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

test('同じターンの手動交代と自動交代でそれぞれの仲間を表示する', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page);
  const observed = await page.evaluate(async () => {
    const battle = window.__nq.scene.getScene('Battle') as MenuBattle & {
      animator: { play(event: BattleEvent): Promise<void> };
      palSprite: Phaser.GameObjects.Image;
      hud: { get(): { allies: { id: string; hp: number }[]; enemy: { hp: number } } };
    };
    const ally = battle.state.ally;
    ally.monsters = ['aomori-ringoron', 'aomori-bunakko'].map((refId, index) => ({
      ...ally.hero,
      id: `partner-${index}`,
      refId,
      name: battle.content.monsters.get(refId)!.name,
      isHero: false,
      hp: index === 0 ? 0 : 10,
    }));
    ally.activeMonsterIndex = 1;
    const previous = battle.hud.get();
    ally.hero.hp = 0;
    battle.state.enemy.hp = 0;
    await battle.animator.play({
      t: 'swap',
      actionId: 'turn:1:action:1',
      from: 'previous',
      to: 'partner-0',
      toHp: 1,
    });
    const incoming = { key: battle.palSprite.texture.key, alpha: battle.palSprite.alpha };
    const afterSwap = battle.hud.get();
    await battle.animator.play({
      t: 'damage',
      actionId: 'turn:1:action:2',
      side: 'ally',
      targetId: 'partner-0',
      amount: 1,
      critical: false,
      elementMult: 1,
      weakness: false,
      scoreBand: null,
      comboMult: 1,
    });
    const afterHit = battle.hud.get();
    await battle.animator.play({ t: 'ko', actionId: 'turn:1:action:2', side: 'ally', targetId: 'partner-0' });
    const knockedOut = battle.palSprite.alpha;
    await battle.animator.play({
      t: 'swap',
      actionId: 'turn:1:action:2',
      from: 'partner-0',
      to: 'partner-1',
      toHp: 10,
      auto: true,
    });
    return {
      incoming,
      knockedOut,
      replacement: battle.palSprite.texture.key,
      allyHp: [afterSwap, afterHit, battle.hud.get()].map((hud) => hud.allies[1]),
      unchanged:
        afterSwap.allies[0]?.hp === previous.allies[0]?.hp && afterSwap.enemy.hp === previous.enemy.hp,
    };
  });
  expect(observed.incoming.key).toContain('aomori-ringoron');
  expect(observed.incoming.alpha).toBe(1);
  expect(observed.knockedOut).toBe(0);
  expect(observed.replacement).toContain('aomori-bunakko');
  expect(observed.allyHp).toMatchObject([
    { id: 'partner-0', hp: 1 },
    { id: 'partner-0', hp: 0 },
    { id: 'partner-1', hp: 10 },
  ]);
  expect(observed.unchanged).toBe(true);
});

test('縦並びのバトルコマンドは下矢印で次の行を選ぶ', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page);
  await page.locator('[data-cmd="skill"]').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-cmd="item"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-cmd="swap"]')).toBeFocused();
});

test('Tabで移ったコマンドと技を選択表示・矢印・Zキーも追従する', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page);
  const skill = page.locator('[data-cmd="skill"]');
  await expect(skill).toBeFocused();
  await page.keyboard.press('Tab');
  const item = page.locator('[data-cmd="item"]');
  await expect(item).toBeFocused();
  await expect(item).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-cmd="swap"]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(item).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('z');
  await expect(page.locator('.nq-menu-skill')).toHaveCount(0);
  await expect(item).toBeFocused();
  const queryBuilds = await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle') as unknown as {
      queryFor(skill: { id: string }): unknown;
      skillOptions(): unknown[];
    };
    const original = battle.queryFor;
    const counts = new Map<string, number>();
    battle.queryFor = (skill) => {
      counts.set(skill.id, (counts.get(skill.id) ?? 0) + 1);
      return original.call(battle, skill);
    };
    try {
      battle.skillOptions();
      return [...counts.values()];
    } finally {
      battle.queryFor = original;
    }
  });
  expect(queryBuilds.length).toBeGreaterThan(1);
  expect(queryBuilds).toEqual(queryBuilds.map(() => 1));
  await skill.click();
  const options = page.locator('[data-skill]');
  await expect(options.first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(options.nth(1)).toBeFocused();
  await expect(options.nth(1)).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Shift+Tab');
  await expect(options.first()).toHaveAttribute('aria-current', 'true');
});

test('静止したマウスの行と矢印で選んだ行を二重に強調しない', async ({ page }, info) => {
  test.setTimeout(90_000);
  await start(page);
  await page.locator('[data-cmd="skill"]').click();
  const options = page.locator('[data-skill]');
  await options.first().hover();
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toBeFocused();
  await page.screenshot({ path: info.outputPath('single-selection.png') });
  const colors = await options.evaluateAll((rows) =>
    rows.slice(0, 2).map((row) => ({
      border: getComputedStyle(row).borderTopColor,
      text: getComputedStyle(row).color,
      shadow: getComputedStyle(row).boxShadow,
    })),
  );
  expect(colors).toHaveLength(2);
  expect(colors[0]!.border).not.toBe(colors[1]!.border);
  expect(colors[0]!.text).not.toBe(colors[1]!.text);
  expect(colors[0]!.shadow).toBe('none');
});

test('道具の説明欄では決定キーで道具を使わずスクロールできる', async ({ page }, info) => {
  test.setTimeout(90_000);
  await start(page);
  await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle') as MenuBattle;
    battle.state.ally.hero.hp = 1;
    const item = [...battle.content.items.values()].find((it) => it.kind === 'consumable' && it.use?.heal)!;
    battle.state.ally.items = { [item.id]: 12 };
    battle.syncViews();
    battle.showCommands();
  });
  const firstCommand = page.locator('[data-cmd="skill"]');
  await expect(firstCommand).toBeFocused();
  await firstCommand.evaluate((button) => {
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    const focused = document.activeElement;
    if (focused instanceof HTMLButtonElement && focused.dispatchEvent(enter)) focused.click();
  });
  const option = page.locator('[data-item]');
  await expect(option).toBeFocused();
  await page.keyboard.press('Tab');
  const detail = page.locator('.nq-menu-foot-item');
  await expect(detail).toBeFocused();
  for (const key of ['Enter', 'z', 'Space']) {
    await detail.press(key);
    await expect(detail).toBeFocused();
    await expect(option.locator('.nq-opt-side')).toHaveText(/12/);
  }
  await page.screenshot({ path: info.outputPath('item-description-focus.png') });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-cmd="skill"]')).toBeVisible();
});

for (const viewport of [
  { width: 960, height: 540 },
  { width: 640, height: 360 },
]) {
  test(`道具と交代は名前・所持数・HPを省略せず読める (${viewport.width}px)`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await start(page);
    // Save data is untouched: populate only this encounter with actual content definitions.
    await page.evaluate(() => {
      const battle = window.__nq.scene.getScene('Battle') as MenuBattle;
      battle.state.ally.hero.hp = 1;
      const items = [...battle.content.items.values()]
        .filter((item) => item.kind === 'consumable' && item.use?.heal)
        .slice(0, 8);
      // 3D表示の説明欄にも収まらない長文で、最終行までのスクロールを検査する。
      const last = items.at(-1)!;
      battle.content.items.set(last.id, { ...last, blurb: last.blurb.repeat(20) });
      battle.state.ally.items = Object.fromEntries(items.map((item) => [item.id, 12]));
      battle.state.ally.monsters = [
        'aomori-nebuta-taisho',
        'aomori-ringoron',
        'aomori-bunakko',
        'aomori-nebutan',
      ].map((id, index) => {
        const monster = battle.content.monsters.get(id)!;
        return {
          ...battle.state.ally.hero,
          id: `menu-${index}`,
          refId: id,
          name: monster.name,
          isHero: false,
          element: monster.element,
          skills: monster.skills,
          hp: index === 2 ? 0 : Math.round(monster.baseStats.hp),
          stats: { ...monster.baseStats, hp: Math.round(monster.baseStats.hp) },
        };
      });
      battle.state.ally.activeMonsterIndex = 0;
      battle.syncViews();
      battle.showCommands();
    });
    const searches = await page.evaluate(() => {
      const battle = window.__nq.scene.getScene('Battle') as unknown as {
        hasQuestion(skill: unknown): boolean;
        commandEvaluationContext(): unknown;
        itemOptions(): unknown;
        swapOptions(): unknown;
      };
      const original = battle.hasQuestion;
      let calls = 0;
      battle.hasQuestion = (skill) => {
        calls += 1;
        return original.call(battle, skill);
      };
      try {
        battle.commandEvaluationContext();
        const baseline = calls;
        battle.itemOptions();
        const item = calls - baseline;
        battle.swapOptions();
        return { baseline, item, swap: calls - baseline - item };
      } finally {
        battle.hasQuestion = original;
      }
    });
    expect(searches.baseline).toBeGreaterThan(0);
    expect(searches).toMatchObject({ item: 0, swap: 0 });
    for (const menu of ['item', 'swap']) {
      const command = page.locator(`[data-cmd="${menu}"]`);
      // A touch activation can reach click without first focusing the command (WebKit).
      if (viewport.width === 640) await command.evaluate((button: HTMLButtonElement) => button.click());
      else await command.click();
      const options = page.locator('.nq-menu .nq-opt');
      await expect(options.first()).toBeVisible();
      await expect(options.first()).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(options.nth(1)).toBeFocused();
      await expect(options.nth(1)).toHaveAttribute('aria-current', 'true');
      await page.keyboard.press('Shift+Tab');
      await expect(options.first()).toHaveAttribute('aria-current', 'true');
      await page.screenshot({ path: info.outputPath(`${menu}-menu.png`) });
      const grid = await page.locator('.nq-menu-grid').boundingBox();
      const firstRow = await options.first().boundingBox();
      expect.soft(grid!.height).toBeGreaterThanOrEqual(firstRow!.height * 2);
      expect
        .soft(await page.locator('.nq-menu-grid').evaluate((el) => el.scrollWidth <= el.clientWidth))
        .toBe(true);
      const rows = await options.evaluateAll((elements) =>
        elements.map((row) => {
          const name = row.querySelector<HTMLElement>('.nq-opt-name')!;
          return {
            name: name.textContent,
            nameFits: name.scrollWidth <= name.clientWidth,
            rowFits: row.scrollWidth <= row.clientWidth,
            hpWidth: row.querySelector<HTMLElement>('[role="meter"]')?.clientWidth,
            hpText: row.querySelector('.nq-bar-value')?.textContent,
          };
        }),
      );
      for (const row of rows) {
        expect.soft(row.nameFits, row.name ?? '').toBe(true);
        expect.soft(row.rowFits).toBe(true);
        if (menu === 'swap') {
          expect(row.hpWidth).toBeGreaterThanOrEqual(80);
          expect(row.hpText).toMatch(/^\d+\/\d+$/);
        }
      }
      await options.first().hover();
      await page.keyboard.press('ArrowDown');
      await expect.soft(options.nth(1)).toBeFocused();
      // Keep the pointer still over the list: automatic scrolling must not steal keyboard selection.
      for (let index = 2; index < (await options.count()); index++) {
        await page.keyboard.press('ArrowDown');
        await expect(options.nth(index)).toBeFocused();
        if (menu === 'swap' && index === 2) {
          await expect(options.nth(index)).toHaveAttribute('aria-disabled', 'true');
          await page.keyboard.press('Enter');
          await expect(page.locator('.nq-menu-swap')).toBeVisible();
        }
      }
      await expect(options.last()).toBeFocused();
      await expect.soft(options.last()).toBeInViewport();
      if (menu === 'item') {
        const detail = page.locator('.nq-menu-foot-item');
        await detail.focus();
        await page.keyboard.press('ArrowUp');
        await expect(options.last()).toHaveAttribute('aria-current', 'true');
        await expect(detail).toBeFocused();
        expect(await detail.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0);
        await detail.press('End');
        await expect.poll(() => detail.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      }
      if (viewport.width === 960) {
        for (const width of [320, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: Math.ceil((width * 9) / 16) });
          await expect(options.last()).toBeInViewport();
          expect(await page.locator('.nq-menu-grid').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
            true,
          );
        }
        await page.setViewportSize(viewport);
      }
      const battleSnapshot = () =>
        page.evaluate(() => {
          const { state } = window.__nq.scene.getScene('Battle') as MenuBattle;
          return { turn: state.turn, items: state.ally.items, active: state.ally.activeMonsterIndex };
        });
      const beforeBack = await battleSnapshot();
      await page.getByRole('button', { name: /もどる/ }).focus();
      await page.keyboard.press('z');
      await expect(command).toBeFocused();
      await expect(command).toHaveAttribute('aria-current', 'true');
      expect(await battleSnapshot()).toEqual(beforeBack);
    }
    expect(errors).toEqual([]);
  });
}

test('長い技名でも技一覧の右枠がスクロール領域に収まる', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page);
  await page.locator('[data-cmd="skill"]').click();
  const grid = page.locator('#nq-battle-skills');
  await expect(grid).toBeVisible();
  const skillName = grid.locator('.nq-opt-name').last();
  await skillName.evaluate((label) => {
    label.textContent = 'おうちの てだすけ';
  });
  expect(await skillName.evaluate((label) => label.scrollWidth <= label.clientWidth)).toBe(true);
  // 長い技名が同じ列の全ボタンを押し広げる回帰を検証する。
  await skillName.evaluate((label) => {
    label.textContent = 'おうちの てだすけ みんなで おてつだい';
  });
  const bounds = await grid.evaluate((list) => ({
    overflow: list.scrollWidth - list.clientWidth,
    clipped: Array.from(list.querySelectorAll('[data-skill]')).some(
      (row) => row.getBoundingClientRect().right > list.getBoundingClientRect().right + 0.5,
    ),
  }));
  expect(bounds).toEqual({ overflow: 0, clipped: false });
});
