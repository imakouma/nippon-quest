import { expect, test } from '@playwright/test';
import type { HudStore, StatusEffectView } from '../../src/ui/battle/store';

test('3D戦闘の状態変化、HPと名前、オトモの技、勝利画面が枠内に収まる', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(
    '/?debug=battle&battleView=3d&party=aomori&enemy=aomori-boss-tsugaru-no-nushi&grade=6&lv=45&ground=mountain',
  );
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: testInfo.outputPath('opening.png') });
  await page.locator('.nq-box').click();
  await expect(page.locator('.orchard-plates .status')).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.screenshot({ path: testInfo.outputPath('commands.png') });
  await expect(page.getByText('ツガルのぬし', { exact: true })).toHaveCount(1);
  await expect(page.locator('.orchard-plates .status:visible')).toHaveCount(3);
  await expect(page.locator('.nq-orchard-gauge b:visible')).toHaveCount(0);
  // 3人のHP欄の下端がそれぞれの頭上の投影位置に追従する。
  const offsets = await page.locator('.orchard-plates').evaluate((plates) => {
    const frame = plates.getBoundingClientRect();
    const scale = frame.height / plates.clientHeight;
    return ['player', 'ally', 'enemy'].map((slot) => {
      const anchor = parseFloat(getComputedStyle(plates).getPropertyValue('--' + slot + '-y'));
      const plate = plates.querySelector('.status.' + slot)!.getBoundingClientRect();
      return Math.abs(plate.bottom - frame.top - anchor * scale);
    });
  });
  for (const offset of offsets) expect(offset).toBeLessThan(1);
  const hud = await page.evaluateHandle(
    () => (window.__nq.scene.getScene('Battle') as unknown as { hud: HudStore }).hud,
  );
  await hud.evaluate((store) => {
    const effects: StatusEffectView[] = [
      { kind: 'attack', direction: 'down', turns: 2 },
      { kind: 'defense', direction: 'up', turns: 2 },
      { kind: 'stopped', direction: 'neutral', turns: 1 },
    ];
    store.set((s) => ({
      combo: { count: 10, percent: 50 },
      enemy: { ...s.enemy!, effects },
      allies: s.allies.map((a) => ({ ...a, effects })),
    }));
  });
  await expect(page.locator('.nq-party .nq-effects')).toHaveCount(2);
  const labels = page.locator('.orchard-plates .status:visible strong');
  expect(
    await labels.evaluateAll((els) =>
      els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
    ),
  ).toEqual([]);

  await hud.evaluate((store) => {
    const battle = window.__nq.scene.getScene('Battle') as unknown as {
      anchorOf(id: string): { x: number; y: number };
      state: { enemy: { id: string }; ally: { hero: { id: string } } };
    };
    const target = battle.anchorOf(battle.state.enemy.id);
    const hero = battle.anchorOf(battle.state.ally.hero.id);
    store.set(() => ({
      popups: [
        { id: 1, ...target, text: '128', kind: 'crit' as const },
        { id: 2, ...hero, text: '+36', kind: 'heal' as const },
      ],
    }));
  });
  const numbers = page.locator('.nq-pop');
  await expect(numbers).toHaveCount(2);
  await expect(numbers.first()).toHaveCSS('color', 'rgb(255, 233, 128)');
  await expect(numbers.last()).toHaveCSS('color', 'rgb(159, 255, 198)');
  await numbers.evaluateAll((nodes) => {
    for (const node of nodes) {
      for (const motion of node.getAnimations()) {
        motion.pause();
        motion.currentTime = 480;
      }
    }
  });
  await expect(numbers.first()).not.toHaveCSS('animation-timing-function', /steps/);
  const top = page.locator(
    '.nq-party, .nq-foe, .nq-combo, .nq-pop, .orchard-toggle:visible, .orchard-plates .status',
  );
  await page.screenshot({ path: testInfo.outputPath('battle-status.png') });
  const collisions = await top.evaluateAll((elements) => {
    const boxes = elements.map((el) => el.getBoundingClientRect());
    const pairs: string[] = [];
    boxes.forEach((a, i) => {
      for (let j = i + 1; j < boxes.length; j++) {
        const b = boxes[j]!;
        if (a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top)
          pairs.push(elements[i]!.className + ' / ' + elements[j]!.className);
      }
    });
    return pairs;
  });
  expect(collisions).toEqual([]);
  await hud.evaluate((store) => store.set(() => ({ popups: [] })));
  await page.locator('[data-cmd="skill"]').click();
  const skills = page.locator('#nq-battle-skills');
  await expect(skills.locator('[data-skill]')).toHaveCount(5);
  await expect(page.locator('.nq-orchard-gauge b:visible')).toHaveCount(6);
  await page.screenshot({ path: testInfo.outputPath('skills.png') });
  expect(await skills.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  const details = page.locator('.nq-skill-details-toggle');
  await expect(page.locator('.nq-menu-skill')).toHaveCSS('transform', 'none');
  await expect(skills.locator('[data-skill]').first()).toHaveCSS('height', '48px');
  // 見上げたときも仲間のHPが技一覧に重ならないようにする。
  await page.locator('.orchard-plates .ally').evaluate((el) => el.style.setProperty('--ally-y', '258px'));
  const hp = (await page.locator('.orchard-plates .ally').boundingBox())!;
  const toggle = (await details.boundingBox())!;
  const list = (await skills.boundingBox())!;
  expect(hp.y + hp.height).toBeLessThan(Math.min(toggle.y, list.y));
  await details.click();
  const panel = (await page.locator('#nq-skill-details').boundingBox())!;
  expect(toggle.y + toggle.height).toBeLessThan(panel.y);
  expect(list.x + list.width).toBeLessThan(panel.x);
  // 2桁の残りMP・最大MPとゲージを並べても、最長のチャージ技を省略しない。
  await hud.evaluate((store) =>
    store.set((s) => ({
      chargeSkills: true,
      cursor: 0,
      skills: s.skills.map((skill, i) =>
        i === 0
          ? { ...skill, name: 'プラスマイナスダンス', mp: 14, maxMp: 14, cost: 50, reason: undefined }
          : skill,
      ),
    })),
  );
  const longest = skills.getByText('プラスマイナスダンス', { exact: true });
  await expect(longest).toBeVisible();
  await expect(skills.locator('.nq-opt-cost-value').first()).toHaveText('50');
  expect(
    await skills
      .locator('.nq-opt-name, .nq-opt-cost-value')
      .evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      ),
  ).toEqual([]);
  await hud.evaluate((store) =>
    store.set({
      menu: 'none',
      result: {
        kind: 'victory',
        xp: 160,
        gold: 100,
        levelFrom: 44,
        level: 45,
        leveledUp: true,
        levelXp: 12,
        levelXpNeeded: 90,
        xpFrom: 0,
        xpTo: 0.13,
        needNext: 78,
        goldLost: 0,
        bonus: 30,
        maxCombo: 10,
        drops: Array.from({ length: 6 }, (_, i) => ({ name: 'どうぐ' + i, count: 1 })),
      },
    }),
  );
  await expect(page.locator('.nq-result-btns button')).toBeVisible();
  await expect(page.locator('.nq-panel')).toBeHidden();
  expect(
    await page
      .locator('.nq-result-victory')
      .evaluate(
        (el) =>
          el instanceof HTMLElement &&
          el.offsetHeight < el.parentElement!.clientHeight &&
          el.scrollHeight <= el.clientHeight + 1,
      ),
  ).toBe(true);
});

test('PCの戦闘は上下まで表示し、リサイズ後も技を選択できる', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 682, height: 899 });
  await page.goto('/?debug=battle&battleView=3d&party=aomori&enemy=iwate-izumiko&lv=8&ground=mountain');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 30_000 });
  await page.locator('.nq-box').click();
  const surface = page.locator('.nq-orchard-field canvas');
  const skill = page.locator('.nq-cmd[data-cmd="skill"]');
  for (const [width, height] of [
    [682, 899],
    [960, 540],
    [1024, 768],
    [540, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('#nq-orientation-notice')).toBeHidden();
    await expect
      .poll(async () => {
        const box = (await surface.boundingBox())!;
        return Math.max(
          Math.abs(box.x),
          Math.abs(box.y),
          Math.abs(box.width - width),
          Math.abs(box.height - height),
        );
      })
      .toBeLessThan(1);
    await expect(skill).toBeInViewport({ ratio: 0.99 });
  }
  await skill.click();
  await expect(page.locator('.nq-menu-skill')).toBeVisible();
});
