/**
 * バトル画面まわりの純粋ロジック：
 *  - GameState → Party / 出現抽選（src/core/battle/setup.ts）
 *  - バトル結果の反映（src/core/progression/battleResult.ts）
 *  - イベント → メッセージ（src/scenes/battle/narrate.ts）
 *  - 文言キーが ja.json に全部あること（i18n）
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { content } from './helpers';
import { createNewGame } from '../../src/core/state/newGame';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import {
  encounterLevel,
  enemyScalingLevel,
  partyFromGameState,
  pickEncounter,
  resolveBattleParty,
  zoneForMap,
} from '../../src/core/battle/setup';
import { NORMAL_BATTLE_RULESET, TUTORIAL_BATTLE_RULESET } from '../../src/core/battle/ruleset';
import {
  applyBattleResult,
  syncHeroLevel,
  xpToNextLevel,
  type BattleSummary,
} from '../../src/core/progression/battleResult';
import { createRng } from '../../src/core/rng';
import { normalizeEvents, narrate, type NarrateCtx } from '../../src/scenes/battle/narrate';
import { format, lookup, setDictionary, type I18nDict } from '../../src/ui/i18n';
import type { BattleEvent } from '../../src/core/battle/types';
import { selectBattleQuestionQuery } from '../../src/scenes/battle/questionQueries';
import { resolveBattleLaunchRuleset } from '../../src/scenes/battle/rulesetSetup';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ja = JSON.parse(readFileSync(join(ROOT, 'content/i18n/ja.json'), 'utf8')) as I18nDict;

beforeAll(() => setDictionary(ja));

const newGame = () => chooseStoryCompanion(createNewGame({ name: 'ハル', grade: 1 }, 0), 'iwate-kagurabi');

describe('GameState → Party', () => {
  it('戦闘外で経験値を得た状態も保存用レベルへ同期できる', async () => {
    const c = await content();
    const gs = newGame();
    gs.player.xp = c.xp.hero[2]!;

    const synced = syncHeroLevel(gs, c.xp.hero);
    expect(synced.player.level).toBe(3);
    expect(gs.player.level).toBe(1);
  });

  it('主人公と相棒が入り、今の HP/MP から始まる', async () => {
    const c = await content();
    const gs = newGame();
    gs.player.hp = 12;
    const party = partyFromGameState(gs, c);
    expect(party.hero.name).toBe('ハル');
    expect(party.hero.hp).toBe(12);
    expect(party.hero.stats.hp).toBe(60);
    expect(party.monsters.map((m) => m.refId)).toEqual(['iwate-kagurabi']);
    // 入門装備は所持していても、バトルへ持ち込む消耗品ではない。
    expect(party.items).toEqual({});
  });

  it('大量の所有データから控えを編成順に読み、同じUIDは最初の記録を使う', async () => {
    const c = await content();
    const gs = newGame();
    const base = gs.party.owned[0]!;
    gs.party.team = [];
    gs.party.bagPlacements = {};
    gs.party.reserve = Array.from({ length: 7 }, (_, index) => `active-${index}`).reverse();
    gs.party.activeUid = 'active-3';
    gs.party.owned = [
      ...Array.from({ length: 250 }, (_, index) => ({ ...base, uid: `stored-${index}` })),
      ...[...gs.party.reserve]
        .reverse()
        .map((uid) => ({ ...base, uid, nickname: uid, skillMp: { skill: 2 } })),
      { ...base, uid: 'active-3', nickname: 'duplicate' },
    ];
    const repeatedSearch = vi.spyOn(gs.party.owned, 'find');
    const party = partyFromGameState(gs, c);
    expect(repeatedSearch).not.toHaveBeenCalled();
    expect(party.monsters.map(({ id }) => id)).toEqual(gs.party.reserve);
    expect(party.monsters[party.activeMonsterIndex]).toMatchObject({
      id: 'active-3',
      name: 'active-3',
      skillMp: { skill: 2 },
    });
  });

  it('HP 0 のセーブでも 1 で始まる（いきなり負けない）', async () => {
    const c = await content();
    const gs = newGame();
    gs.player.hp = 0;
    expect(partyFromGameState(gs, c).hero.hp).toBe(1);
  });

  it('レベルごとの小さな成長とLv5の攻撃節目成長を戦闘ステータスへ反映する', async () => {
    const c = await content();
    const level1 = newGame();
    const level2 = newGame();
    const level5 = newGame();
    level2.player.xp = c.xp.hero[1]!;
    level5.player.xp = c.xp.hero[4]!;

    const before = partyFromGameState(level1, c).hero;
    const afterLevel = partyFromGameState(level2, c).hero;
    const afterMilestone = partyFromGameState(level5, c).hero;
    expect(afterLevel.level).toBe(2);
    expect(afterLevel.stats.hp).toBeGreaterThan(before.stats.hp);
    expect(afterLevel.stats.scienceAtk).toBe(before.stats.scienceAtk);
    expect(afterMilestone.level).toBe(5);
    expect(afterMilestone.stats.scienceAtk).toBeGreaterThan(afterLevel.stats.scienceAtk);
  });

  it('content に無いモンスターは連れていかない', async () => {
    const c = await content();
    const gs = newGame();
    gs.party.owned.push({ uid: 'ghost', monsterId: 'no-such-monster', level: 1, levelCap: 10, xp: 0 });
    expect(partyFromGameState(gs, c).monsters).toHaveLength(1);
  });

  it('ruleset の party source に応じて保存 party または supplied party を選ぶ', async () => {
    const c = await content();
    const supplied = partyFromGameState(newGame(), c);
    const saved = partyFromGameState(newGame(), c);

    expect(
      resolveBattleParty(NORMAL_BATTLE_RULESET, {
        saved: () => saved,
      }),
    ).toBe(saved);
    expect(
      resolveBattleParty(TUTORIAL_BATTLE_RULESET, {
        saved: () => {
          throw new Error('saved party must not be read');
        },
        provided: supplied,
      }),
    ).toBe(supplied);
  });

  it('supplied party ruleset で party が無ければ明示 error にする', () => {
    expect(() =>
      resolveBattleParty(TUTORIAL_BATTLE_RULESET, {
        saved: () => {
          throw new Error('saved party must not be read');
        },
      }),
    ).toThrow(/provided party/i);
  });
});

describe('Battle launch ruleset', () => {
  it('既存 launch と script source を normal / boss / event へ解決する', () => {
    const base = { encounterSource: { type: 'random' as const }, isBoss: false, devMode: false };

    expect(resolveBattleLaunchRuleset(base).id).toBe('normal');
    expect(resolveBattleLaunchRuleset({ ...base, isBoss: true }).id).toBe('boss');
    expect(resolveBattleLaunchRuleset({ ...base, encounterSource: { type: 'script' } }).id).toBe('event');
  });

  it('闘技場ではライバルのモンスターを仲間にできない', () => {
    const wild = resolveBattleLaunchRuleset({ encounterSource: { type: 'random' } });
    const arena = resolveBattleLaunchRuleset({
      encounterSource: { type: 'arena', opponentId: 'rival-kenta' },
    });
    expect(wild.recruitment.mode).toBe('standard');
    expect(arena).toEqual({ ...wild, recruitment: { mode: 'disabled' } });
  });

  it('明示 tutorial kind を source より優先する', () => {
    expect(
      resolveBattleLaunchRuleset({
        kind: 'tutorial',
        encounterSource: { type: 'script' },
        isBoss: false,
        devMode: false,
      }).id,
    ).toBe('tutorial');
  });
});

describe('Battle question ruleset', () => {
  const skillDriven = { subject: 'sansu' as const, gradeRange: [1, 2] as [1, 2] };
  const scripted = [
    { subject: 'kokugo' as const, gradeRange: [1, 1] as [1, 1], tags: ['tutorial:first'] },
    { subject: 'rika' as const, gradeRange: [2, 2] as [2, 2], tags: ['tutorial:second'] },
  ];

  it('通常戦だけ技の問い合わせを作り、台本戦は指定順で巡回する', () => {
    const skillQuery = vi.fn(() => skillDriven);
    expect(selectBattleQuestionQuery(TUTORIAL_BATTLE_RULESET.questions, skillQuery, scripted, 1)).toBe(
      scripted[1],
    );
    expect(selectBattleQuestionQuery(TUTORIAL_BATTLE_RULESET.questions, skillQuery, scripted, 2)).toBe(
      scripted[0],
    );
    expect(skillQuery).not.toHaveBeenCalled();
    expect(selectBattleQuestionQuery(NORMAL_BATTLE_RULESET.questions, skillQuery, scripted, 1)).toBe(
      skillDriven,
    );
    expect(skillQuery).toHaveBeenCalledTimes(1);
  });

  it('scripted query が無い状態を skill-driven へ黙って fallback しない', () => {
    const skillQuery = vi.fn(() => skillDriven);
    expect(() => selectBattleQuestionQuery(TUTORIAL_BATTLE_RULESET.questions, skillQuery, [], 0)).toThrow(
      /scripted question/i,
    );
    expect(skillQuery).not.toHaveBeenCalled();
  });
});

describe('エンカウント', () => {
  it('マップキーからゾーンを決める', () => {
    expect(zoneForMap('aomori-field')).toBe('field');
    expect(zoneForMap('aomori-dungeon')).toBe('dungeon');
    expect(zoneForMap('aomori-town')).toBeNull();
    expect(zoneForMap('tohoku-island')).toBeNull();
  });

  it('県のテーブルから抽選し、同じシードなら同じ結果', async () => {
    const c = await content();
    const aomori = c.areas.get('aomori')!;
    const a = pickEncounter(aomori, 'field', createRng('enc'));
    const b = pickEncounter(aomori, 'field', createRng('enc'));
    expect(a).toBe(b);
    expect(aomori.encounters[0]!.table.map((t) => t.monsterId)).toContain(a);
  });

  it('テーブルが無い県は null', async () => {
    const c = await content();
    // 47 都道府県 ぜんぶに 出現表が 入ったので、表の 無い 県を その場で 作って ためす
    const empty = { ...c.areas.get('tokyo')!, encounters: [] };
    expect(pickEncounter(empty, 'field', createRng('x'))).toBeNull();
  });

  it('出現レベルは 1 未満にならない', () => {
    for (let i = 0; i < 50; i++) expect(encounterLevel(1, createRng(`lv${i}`))).toBeGreaterThanOrEqual(1);
  });

  it('主人公がLv100を超えても敵の自動追従はLv100を超えない', () => {
    expect(enemyScalingLevel(200)).toBe(100);
    expect(enemyScalingLevel(200, 120)).toBe(100);
    for (let i = 0; i < 50; i++)
      expect(encounterLevel(200, createRng(`post100-${i}`))).toBeLessThanOrEqual(100);
  });
});

const summary = (over: Partial<BattleSummary> = {}): BattleSummary => ({
  outcome: 'victory',
  enemyRefId: 'aomori-ringoron',
  enemyLevel: 2,
  heroHp: 20,
  heroMp: 4,
  heroMaxHp: 40,
  heroMaxMp: 10,
  xp: 12,
  gold: 8,
  drops: ['aomori-ringo'],
  items: { 'akita-kiritanpo': 2 },
  recruitAccepted: false,
  perfectBySubject: { sansu: 2 },
  ...over,
});

describe('バトル結果の反映（GDD §4.5〜4.6）', () => {
  it('勝利：経験値・ゴールド・ドロップ・図鑑・カウンタ', () => {
    const { state } = applyBattleResult(newGame(), summary(), { defeatGoldLossRate: 0.1 });
    expect(state.player.xp).toBe(12);
    expect(state.player.gold).toBe(108);
    expect(state.player.hp).toBe(20);
    expect(state.inventory['aomori-ringo']).toBe(1);
    expect(state.dex.items).toContain('aomori-ringo');
    expect(state.inventory['akita-kiritanpo']).toBe(2);
    expect(state.dex.monsters).toContain('aomori-ringoron');
    expect(state.progress.counters['defeat:aomori-ringoron']).toBe(1);
    expect(state.progress.counters['perfect:sansu']).toBe(2);
  });

  it('元の GameState は書き換えない', () => {
    const gs = newGame();
    applyBattleResult(gs, summary(), { defeatGoldLossRate: 0.1 });
    expect(gs.player.xp).toBe(0);
  });

  it('勝利報酬とカウンターが安全整数を超えてセーブ不能にならない', () => {
    const gs = newGame();
    gs.player.xp = Number.MAX_SAFE_INTEGER;
    gs.player.gold = Number.MAX_SAFE_INTEGER;
    gs.inventory['aomori-ringo'] = Number.MAX_SAFE_INTEGER;
    gs.progress.counters['defeat:aomori-ringoron'] = Number.MAX_SAFE_INTEGER;
    gs.progress.counters['perfect:sansu'] = Number.MAX_SAFE_INTEGER;

    const { state } = applyBattleResult(gs, summary(), { defeatGoldLossRate: 0.1 });

    expect(state.player.xp).toBe(Number.MAX_SAFE_INTEGER);
    expect(state.player.gold).toBe(Number.MAX_SAFE_INTEGER);
    expect(state.inventory['aomori-ringo']).toBe(Number.MAX_SAFE_INTEGER);
    expect(state.progress.counters['defeat:aomori-ringoron']).toBe(Number.MAX_SAFE_INTEGER);
    expect(state.progress.counters['perfect:sansu']).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('敗北：ゴールド 10% を失い、HP/MP 全快。仲間は失わない', () => {
    const { state, goldLost } = applyBattleResult(
      newGame(),
      summary({ outcome: 'defeat', heroHp: 0, xp: 0, gold: 0, drops: [] }),
      { defeatGoldLossRate: 0.1 },
    );
    expect(goldLost).toBe(10);
    expect(state.player.gold).toBe(90);
    expect(state.player.hp).toBe(40);
    expect(state.player.mp).toBe(10);
    expect(state.player.xp).toBe(0);
    expect(state.party.owned).toHaveLength(1);
  });

  it('にげた：経験値もゴールドも増えない', () => {
    const { state } = applyBattleResult(newGame(), summary({ outcome: 'fled' }), { defeatGoldLossRate: 0.1 });
    expect(state.player.xp).toBe(0);
    expect(state.player.gold).toBe(100);
  });

  it('仲間化（さそって成功 / 勝利後に はい）でパーティに加わる', () => {
    const a = applyBattleResult(newGame(), summary({ outcome: 'recruited' }), { defeatGoldLossRate: 0.1 });
    expect(a.newMonsterUid).not.toBeNull();
    expect(a.state.party.owned.map((o) => o.monsterId)).toContain('aomori-ringoron');
    const b = applyBattleResult(newGame(), summary({ recruitAccepted: true }), { defeatGoldLossRate: 0.1 });
    expect(b.state.party.owned).toHaveLength(2);
    const c = applyBattleResult(newGame(), summary({ recruitAccepted: false }), { defeatGoldLossRate: 0.1 });
    expect(c.state.party.owned).toHaveLength(1);
  });

  it('同じモンスターを 2 回仲間にしても uid が重ならない', () => {
    let gs = newGame();
    for (let i = 0; i < 2; i++)
      gs = applyBattleResult(gs, summary({ outcome: 'recruited' }), { defeatGoldLossRate: 0.1 }).state;
    const uids = gs.party.owned.map((o) => o.uid);
    expect(new Set(uids).size).toBe(uids.length);
  });

  it('次のレベルまでの経験値（xp.json は index = Lv-1 の累積）', async () => {
    const c = await content();
    expect(xpToNextLevel(c.xp.hero, 1, 0)).toEqual({ need: 20, ratio: 0 });
    expect(xpToNextLevel(c.xp.hero, 1, 10).ratio).toBeCloseTo(0.5);
    expect(xpToNextLevel([0, 10], 2, 99)).toEqual({ need: 0, ratio: 1 });
  });
});

const ctx: NarrateCtx = {
  nameOf: (id) => ({ hero: 'ハル', pal: 'ネブタン' })[id] ?? id,
  skillName: () => 'たしざんぎり',
  itemName: () => 'りんご',
  elementName: (el) => (ja.elements as Record<string, string>)[el] ?? el,
  subjectName: (s) => (ja.subjects as Record<string, string>)[s] ?? s,
  enemyName: 'リンゴロン',
  isBossBattle: false,
};

const ACTION = { actionId: 'turn:1:action:0' as const };

describe('メッセージ（narrate）', () => {
  it('技をくりだした仲間の名前と技名を表示する', () => {
    expect(
      narrate(
        {
          t: 'act',
          ...ACTION,
          side: 'ally',
          actorId: 'pal',
          targetIds: ['enemy'],
          command: 'skill',
          skillId: 'sk-math-1-01',
        },
        ctx,
      ),
    ).toEqual(['ネブタンは たしざんぎりを くりだした！']);
  });

  it('どうぐを使った文ではオトモを使用先として表示する', () => {
    expect(narrate({ t: 'itemUsed', ...ACTION, itemId: 'aomori-ringo', targetId: 'pal' }, ctx)).toEqual([
      'ネブタンに りんごを つかった！',
    ]);
  });

  it('どうぐ → かいふく の順に並べ替える', () => {
    const ev: BattleEvent[] = [
      { t: 'heal', ...ACTION, side: 'ally', targetId: 'hero', amount: 30 },
      { t: 'itemUsed', ...ACTION, itemId: 'aomori-ringo', targetId: 'hero' },
    ];
    expect(normalizeEvents(ev).map((e) => e.t)).toEqual(['itemUsed', 'heal']);
  });

  it('ダメージと相性の文', () => {
    const lines = narrate(
      {
        t: 'damage',
        ...ACTION,
        side: 'enemy',
        targetId: 'enemy',
        amount: 14,
        critical: false,
        elementMult: 2,
        weakness: true,
        scoreBand: 'perfect',
        comboMult: 1,
      },
      ctx,
    );
    expect(lines).toEqual([
      'リンゴロンに 14の ダメージを あたえた！',
      'じゃくてんを ついた！',
      'よく きいている！',
    ]);
  });

  it('かいしんの いちげき は ダメージの 前に 言う', () => {
    const lines = narrate(
      {
        t: 'damage',
        ...ACTION,
        side: 'enemy',
        targetId: 'enemy',
        amount: 21,
        critical: true,
        elementMult: 1,
        weakness: false,
        scoreBand: null,
        comboMult: 1.1,
      },
      ctx,
    );
    expect(lines).toEqual(['かいしんの いちげき！', 'リンゴロンに 21の ダメージを あたえた！']);
  });

  it('コンボ・ゲージ・コマンドゲージの 文（いつも 出る ゲージの チャージは 文に しない）', () => {
    expect(narrate({ t: 'combo', ...ACTION, count: 3, bonus: 1.15 }, ctx)).toEqual([
      '3コンボ！ いりょく +15%',
    ]);
    const charge: Extract<BattleEvent, { t: 'gaugeCharge' }> = {
      t: 'gaugeCharge',
      ...ACTION,
      subject: 'sansu',
      amount: 40,
      value: 40,
      max: 100,
      boosted: false,
      unlocked: [],
    };
    expect(narrate({ ...charge, unlocked: [] }, ctx)).toEqual([]);
    expect(narrate({ ...charge, unlocked: ['sk-kuku-rush'] }, ctx)).toEqual([
      'たしざんぎりが うてるように なった！',
    ]);
    expect(narrate({ ...charge, value: 100 }, ctx)).toEqual(['さんすうゲージが まんたん！']);
    expect(narrate({ t: 'gaugeShort', subject: 'sansu', need: 50, have: 20 }, ctx)).toEqual([
      'さんすうゲージが たりない！ あと 30 ためよう',
    ]);
    expect(narrate({ t: 'turnStart', turn: 2 }, ctx)).toEqual([]);
    expect(narrate({ t: 'swap', ...ACTION, from: 'pal', to: 'pal2', toHp: 10, auto: true }, ctx)).toEqual([
      'pal2が まえに でた！',
    ]);
  });

  it('ボス戦で逃げられないときの文', () => {
    expect(narrate({ t: 'fleeAttempt', success: false, chance: 0 }, { ...ctx, isBossBattle: true })).toEqual([
      '強[つよ]い ワスレモノからは にげられない！',
    ]);
  });

  it('「みを まもっている」の直後の防御アップは言い直さない', () => {
    const act: BattleEvent = {
      t: 'act',
      ...ACTION,
      side: 'enemy',
      actorId: 'enemy',
      targetIds: ['enemy'],
      command: 'defend',
    };
    const buff: BattleEvent = {
      t: 'buff',
      ...ACTION,
      side: 'enemy',
      targetId: 'enemy',
      stat: 'def',
      mult: 1.5,
      turns: 1,
    };
    expect(narrate(buff, ctx, act)).toEqual([]);
    expect(narrate(buff, ctx)).toEqual(['リンゴロンの ぼうぎょが あがった！']);
  });

  it('全イベント型で例外を出さない', () => {
    const all: BattleEvent[] = [
      {
        t: 'act',
        ...ACTION,
        side: 'ally',
        actorId: 'hero',
        targetIds: ['enemy'],
        command: 'skill',
        skillId: 'sk',
      },
      {
        t: 'act',
        ...ACTION,
        side: 'ally',
        actorId: 'pal',
        targetIds: ['enemy'],
        command: 'attack',
        auto: true,
      },
      { t: 'heal', ...ACTION, side: 'ally', targetId: 'hero', amount: 3 },
      { t: 'buff', ...ACTION, side: 'ally', targetId: 'hero', stat: 'def', mult: 1.3, turns: 3 },
      { t: 'status', ...ACTION, targetId: 'enemy', turns: 2 },
      { t: 'skipTurn', ...ACTION, targetId: 'enemy', remain: 0 },
      { t: 'turnStart', turn: 3 },
      { t: 'weaknessRevealed', ...ACTION, targetId: 'enemy', element: 'hino' },
      { t: 'scanFailed', ...ACTION, targetId: 'enemy' },
      { t: 'combo', ...ACTION, count: 3, bonus: 1.15 },
      {
        t: 'gaugeCharge',
        ...ACTION,
        subject: 'kokugo',
        amount: 40,
        value: 100,
        max: 100,
        boosted: true,
        unlocked: [],
      },
      { t: 'gaugeUse', ...ACTION, subject: 'kokugo', amount: 50, value: 50 },
      { t: 'gaugeShort', subject: 'rika', need: 100, have: 0 },
      { t: 'itemUsed', ...ACTION, itemId: 'aomori-ringo', targetId: 'pal' },
      { t: 'itemUsed', ...ACTION, itemId: 'common-musubi-dama', targetId: 'enemy', side: 'enemy' },
      { t: 'recruitGift', ...ACTION, itemId: 'aomori-ringo', targetId: 'enemy' },
      { t: 'swap', ...ACTION, from: 'pal', to: 'hero', toHp: 10 },
      { t: 'recruitAttempt', ...ACTION, targetId: 'enemy', success: false, chance: 0.1 },
      { t: 'recruited', ...ACTION, monsterId: 'x' },
      { t: 'fleeAttempt', ...ACTION, success: false, chance: 0.3 },
      { t: 'fled', ...ACTION },
      { t: 'ko', ...ACTION, side: 'ally', targetId: 'pal' },
      { t: 'bossPhase', ...ACTION, phaseIndex: 1, element: 'none', line: 'がおー' },
      { t: 'victory', ...ACTION, xp: 1, gold: 1, drops: [], recruitOffer: false, bonus: 1, maxCombo: 0 },
      { t: 'defeat', ...ACTION },
    ];
    for (const e of all) for (const line of narrate(e, ctx)) expect(line).not.toMatch(/^battle\./);
  });
});

describe('文言キー（content/i18n/ja.json）', () => {
  it('空のどうぐ・いれかえを押したときの案内がある', () => {
    expect(lookup(ja, 'battle.noItems')).toBe('どうぐが ないよ');
    expect(lookup(ja, 'battle.noPartner')).toBe('いれかえられる なかまが いないよ');
  });

  it('format は {name} を埋め、知らない {x} は残す', () => {
    expect(format('{a}と{b}', { a: 1 })).toBe('1と{b}');
  });

  it('コードで使っているキーが全部 ja.json にある', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = join(d, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(n)) files.push(p);
      }
    };
    walk(join(ROOT, 'src'));
    const keys = new Set<string>();
    for (const f of files)
      for (const m of readFileSync(f, 'utf8').matchAll(
        /['"]((?:battle|cmd|ui|elements|subjects|feedback|field|question)\.[A-Za-z]+)['"]/g,
      ))
        keys.add(m[1]!);
    expect(keys.size).toBeGreaterThan(20);
    const missing = [...keys].filter((k) => lookup(ja, k) === undefined);
    expect(missing).toEqual([]);
  });
});

describe('前の セーブの どうぐ', () => {
  it('content に 無い どうぐ（なくした やくそう）は バトルに もちこまない', async () => {
    const c = await content();
    const gs = newGame();
    gs.inventory = { 'common-yakusou': 3, 'aomori-ringo': 1 };
    gs.party.bagItems = ['common-yakusou', 'aomori-ringo'];
    expect(partyFromGameState(gs, c).items).toEqual({ 'aomori-ringo': 1 });
  });
});

describe('主人公の技編成', () => {
  it('初期習得技を失わず4つとバースト2つだけを戦闘に持ち込む', async () => {
    const c = await content();
    const gs = newGame();
    const learned = [...gs.player.skills];
    const hero = partyFromGameState(gs, c).hero;
    expect(gs.player.skills).toEqual(learned);
    expect(learned).toContain('sk-katakana-shibari');
    const normal = learned.filter((id) => c.skills.get(id)?.costGauge === 0).slice(0, 4);
    expect(hero.skills).toEqual([...normal, 'sk-burst-kokugo', 'sk-burst-sansu']);
    expect(hero.skillLoadoutActive).toBe(true);
  });
});

it('戦闘後は主人公と仲間の技MPを個別に持ち越し、敗北時は回復する', () => {
  const game = newGame();
  const uid = game.party.owned[0]!.uid;
  const result = summary({
    heroSkillMp: { 'sk-kazoe-giri': 2 },
    monsterSkillMp: { [uid]: { 'sk-hinoko': 1 } },
  });
  const saved = applyBattleResult(game, result, { defeatGoldLossRate: 0.1 }).state;
  expect(saved.player.skillMp).toEqual({ 'sk-kazoe-giri': 2 });
  expect(saved.party.owned[0]!.skillMp).toEqual({ 'sk-hinoko': 1 });
  const restored = applyBattleResult(saved, summary({ outcome: 'defeat' }), {
    defeatGoldLossRate: 0.1,
  }).state;
  expect(restored.player.skillMp).toEqual({});
  expect(restored.party.owned[0]!.skillMp).toEqual({});
});
