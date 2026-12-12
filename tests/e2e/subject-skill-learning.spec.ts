import mathQuestions from '../../content/math-roadmap-questions.json' with { type: 'json' };
import subjectQuestions from '../../content/subject-roadmap-questions.json' with { type: 'json' };
import mathLevels from '../../content/math-skill-level-units.json' with { type: 'json' };
import mathUnlock from '../../content/math-skill-prerequisites.json' with { type: 'json' };
import subjectRules from '../../content/subject-skill-unit-rules.json' with { type: 'json' };
import { expect, test } from '@playwright/test';
import { advanceQuestionFeedback } from './helpers/questionReview';
import { completeNewGameSetup } from './newGame';
import type Phaser from 'phaser';
import type { BattleState } from '../../src/core/battle/types';
import type { ContentIndex } from '../../src/core/content/loader';
import type { Skill } from '../../src/core/content/schemas';
import type { GameState } from '../../src/core/state/schema';
import type { QuestionBank } from '../../src/questions/engine/bank';

type SkillBattle = Phaser.Scene & {
  bank: QuestionBank;
  content: ContentIndex;
  gs: GameState;
  state: BattleState;
  askSkill(skill: Skill): Promise<{ score: number }>;
  syncViews(): void;
  showCommands(): void;
};

declare global {
  interface Window {
    __subjectSkillResult: Promise<{ score: number }>;
  }
}

const examples = [
  {
    subject: 'sansu',
    grade: 1,
    question: 'sansu.g1.tokei.0001',
    skill: 'sk-math-1-09',
    unlocks: 'sk-math-2-09',
    expectedLevel: 2,
    answer: '7じ',
  },
  {
    subject: 'kokugo',
    grade: 1,
    question: 'kokugo.g1.katakana.0001',
    skill: 'sk-kokugo-1-kana',
    unlocks: 'sk-kokugo-3-roman',
    expectedLevel: 3,
    answer: 'バス',
  },
  {
    subject: 'eigo',
    grade: 3,
    question: 'eigo.g3.greetings-preferences.0001',
    skill: 'sk-eigo-greeting',
    unlocks: 'sk-eigo-clock',
    expectedLevel: 2,
    answer: 'Good morning.',
  },
  {
    subject: 'seikatsu',
    grade: 1,
    question: 'seikatsu.g1.next-grade.0002',
    skill: 'sk-seikatsu-growth',
    unlocks: 'sk-seikatsu-future',
    expectedLevel: 2,
    answer: 'れんしゅうして、できることが ふえた',
  },
  {
    subject: 'rika',
    grade: 3,
    question: 'legacy.rika.g3.cur-1503-10.e58ebf4e9b98',
    skill: 'sk-rika-g3-weight',
    unlocks: 'sk-rika-g4-air-water',
    expectedLevel: 2,
    answer: 'グラム',
  },
  {
    subject: 'shakai',
    grade: 3,
    question: 'legacy.shakai.g3.cur-1403-04.6c7309d0aa1f',
    skill: 'sk-shakai-g3-change',
    unlocks: 'sk-shakai-g4-heritage',
    expectedLevel: 2,
    answer: 'そろばん',
  },
] as const;

const units: Record<string, string[]> = { ...mathQuestions, ...subjectQuestions };
const rules: Record<string, { unlock: string[]; levels: string[][] }> = { ...subjectRules };
for (const [id, levels] of Object.entries(mathLevels)) {
  rules[id] = { unlock: mathUnlock[id as keyof typeof mathUnlock], levels };
}

for (const item of examples) {
  test(`${item.subject}: 単元最後の満点で技が育ち、新しい技を習得する`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(`/?debug=battle&grade=${item.grade}&resetSaves=1`);
    await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
    await page.locator('.nq-box').click();
    const current = rules[item.skill]!;
    const unlock = rules[item.unlocks]!.unlock;
    const stageUnits = current.levels.slice(0, item.expectedLevel - 1).flat();
    const required = new Set([...current.unlock, ...stageUnits, ...unlock]);
    const perfect = [...required].flatMap((unit) => units[unit]!).filter((id) => id !== item.question);
    expect(stageUnits.some((unit) => units[unit]!.includes(item.question))).toBe(true);
    expect(unlock.some((unit) => units[unit]!.includes(item.question))).toBe(true);
    await page.evaluate(
      ({ question, skill, unlocks, expectedLevel, perfect }) => {
        const battle = window.__nq.scene.getScene('Battle') as SkillBattle;
        const entry = battle.bank.get(question);
        const learned = battle.content.skills.get(skill);
        if (!entry || !learned) throw new Error(`fixture missing: ${question} / ${skill}`);
        const subject = battle.bank.subject.bind(battle.bank);
        battle.bank.subject = (name) => (name === entry.subject ? [entry] : subject(name));
        const counters = battle.gs.progress.counters;
        const prefix = entry.subject === 'sansu' ? 'addition-perfect:' : entry.subject + '-perfect:';
        perfect.forEach((id) => {
          counters[prefix + id] = 1;
        });
        const levelPrefix = entry.subject === 'sansu' ? 'math' : entry.subject;
        counters[levelPrefix + '-level:' + skill] = expectedLevel - 1;
        battle.gs.player.skills = [
          ...new Set([...battle.gs.player.skills.filter((id) => id !== unlocks), skill]),
        ];
        window.__subjectSkillResult = battle.askSkill(learned);
      },
      { ...item, perfect },
    );
    const correct = page
      .locator('.nq-choice')
      .filter({ has: page.locator('.nq-choice-content').getByText(item.answer, { exact: true }) });
    await correct.click();
    await advanceQuestionFeedback(page);
    await expect.poll(() => page.evaluate(async () => (await window.__subjectSkillResult).score)).toBe(1);
    const learned = await page.evaluate(({ skill, subject }) => {
      const battle = window.__nq.scene.getScene('Battle') as SkillBattle;
      const prefix = subject === 'sansu' ? 'math' : subject;
      return {
        skills: battle.gs.player.skills,
        level: battle.gs.progress.counters[`${prefix}-level:${skill}`],
      };
    }, item);
    expect(learned.skills).toContain(item.unlocks);
    expect(learned.level).toBe(item.expectedLevel);
    await page.evaluate(({ skill }) => {
      const battle = window.__nq.scene.getScene('Battle') as SkillBattle;
      battle.state.ally.hero.skills = [skill];
      battle.syncViews();
      battle.showCommands();
    }, item);
    await page.locator('[data-cmd="skill"]').click();
    await expect(page.locator(`[data-skill="${item.skill}"]`)).toBeVisible();
    await page.locator(`[data-skill="${item.skill}"]`).click();
    await expect(correct).toBeVisible();
    await correct.click();
    await advanceQuestionFeedback(page);
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const battle = window.__nq.scene.getScene('Battle') as SkillBattle;
            return battle.state.turn > 1 || battle.state.outcome !== 'ongoing';
          }),
        { timeout: 30_000 },
      )
      .toBe(true);
    const repeated = await page.evaluate(({ skill, subject, unlocks }) => {
      const game = (window.__nq.scene.getScene('Battle') as SkillBattle).gs;
      return {
        level: game.progress.counters[(subject === 'sansu' ? 'math' : subject) + '-level:' + skill],
        copies: game.player.skills.filter((id) => id === unlocks).length,
      };
    }, item);
    expect(repeated).toEqual({ level: item.expectedLevel, copies: 1 });
  });
}

test('各教科の習得済み技を編成画面で選んで保存できる', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  const names = [
    'とけいのはり',
    'かなのきらめき',
    'ハローウィンド',
    'せいちょうの ひかり',
    'おもりドン',
    'くらしのタイムジャンプ',
  ];
  await page.evaluate(
    (ids) => {
      const game = window.__nq;
      const state = game.registry.get('game') as GameState;
      state.player.skills = [...new Set([...state.player.skills, ...ids])];
      game.registry.set('game', state);
    },
    examples.map((item) => item.skill),
  );
  await page.getByRole('button', { name: 'メニュー', exact: true }).click();
  await page
    .getByRole('group', { name: 'メニュー' })
    .getByRole('button', { name: 'わざ', exact: true })
    .click();
  const editor = page.getByRole('region', { name: 'わざの へんせい' });
  const slots = editor.getByRole('group', { name: /ふつうの わざ/ }).getByRole('button');
  for (const [index, item] of examples.entries()) {
    await slots.nth(3).click();
    await editor
      .locator('.nq-hero-skill-list')
      .getByRole('button', { name: new RegExp(names[index]!) })
      .click();
    await editor.getByRole('button', { name: /この.*(?:枠|わく).*セット/ }).click();
    await expect
      .poll(() =>
        page.evaluate((id) => {
          const state = window.__nq.registry.get('game') as GameState;
          return state.player.skillLoadout?.normal.includes(id) ?? false;
        }, item.skill),
      )
      .toBe(true);
  }
});

test('防災の技は戦闘の詳細に防御効果を表示する', async ({ page }, info) => {
  await page.goto('/?debug=battle&grade=3&resetSaves=1');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').click();
  await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle') as SkillBattle;
    battle.state.ally.hero.skills = ['sk-shakai-g3-safety'];
    battle.syncViews();
    battle.showCommands();
  });
  await page.locator('[data-cmd="skill"]').click();
  await page.locator('[data-skill="sk-shakai-g3-safety"]').focus();
  await page.locator('.nq-skill-details-toggle').click();
  await expect(page.locator('#nq-skill-details')).toContainText('30%で じぶんの ぼうぎょアップ');
  await page.screenshot({ path: info.outputPath('safety-skill-effect.png') });
});
