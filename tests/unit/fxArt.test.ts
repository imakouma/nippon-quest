import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { Motions } from '../../src/scenes/battle/motions';
import type { SkillLook } from '../../src/rendering/battle/skillLook';

// 3D戦闘の裏で画像や図形を作っていないことも確認するため、描画APIは持たせない。
function clock() {
  let elapsed = 0;
  const scene = {
    time: {
      delayedCall(ms: number, done: () => void) {
        elapsed += ms;
        done();
      },
    },
  } as unknown as Phaser.Scene;
  return { fx: new Motions(scene), elapsed: () => elapsed };
}

describe('3D戦闘の演出待ち', () => {
  it.each([
    ['hino', 780],
    ['mizu', 1160],
    ['mori', 620],
    ['tsuchi', 1040],
    ['kaze', 1170],
    ['denki', 1060],
    ['hikari', 1060],
    ['esper', 1320],
    ['yami', 1320],
    ['none', 450],
  ] as const)('最終進化・★3の %s', async (element, ms) => {
    const { fx, elapsed } = clock();
    await fx.skill(element, 3, 3);
    expect(elapsed()).toBe(ms);
  });

  it.each([
    [1, 460],
    [2, 1300],
    [3, 1780],
  ])('進化段階 %i のモチーフ', async (tier, ms) => {
    const { fx, elapsed } = clock();
    await fx.motifStrike(tier);
    expect(elapsed()).toBe(ms);
  });

  it.each([
    ['cross', 280],
    ['thrust', 260],
    ['spin', 490],
  ] as const)('%s の斬撃', async (kind, ms) => {
    const { fx, elapsed } = clock();
    await fx.swing(kind);
    expect(elapsed()).toBe(ms);
  });

  it.each([
    ['barrier', 980],
    ['heal', 910],
    ['scan', 1180],
    ['weaken', 520],
    ['attack', 720],
  ] as const)('%s の技の中間動作', async (kind, ms) => {
    const { fx, elapsed } = clock();
    await fx.subjectStream(kind);
    expect(elapsed()).toBe(ms);
  });

  it.each([
    ['write', null, 1020],
    ['lab', null, 860],
    ['lab', 'prism', 1080],
    ['lab', 'ice', 920],
    ['stamp', null, 850],
    ['nature', null, 700],
    ['speech', null, 820],
  ] as const)('%s の決め動作（%s）', async (style, extra, ms) => {
    const { fx, elapsed } = clock();
    await fx.subjectFinish({ style, extra, kind: 'attack' });
    expect(elapsed()).toBe(ms);
  });

  it('自分への技と、進化前の攻撃は短い待ち時間を使う', async () => {
    const { fx, elapsed } = clock();
    await fx.charge(false);
    await fx.guardRing();
    expect(elapsed()).toBe(300 + 480);
    await fx.skill('denki', 3, 1);
    await fx.finisher(3, 1);
    expect(elapsed()).toBe(300 + 480 + 520 + 220);
  });

  it('必殺技の前後はカメラや画像に依存せず、攻撃の間を保つ', async () => {
    const { fx, elapsed } = clock();
    const stage = await fx.stageIn();
    expect(elapsed()).toBe(180);
    await stage.dim();
    expect(elapsed()).toBe(180 + 140);
    await fx.finisher(3, 3);
    await stage.end();
    expect(elapsed()).toBe(180 + 140 + 470 + 220);
  });

  it('むすび玉を投げる', async () => {
    const { fx, elapsed } = clock();
    await fx.throwMusubiDama();
    expect(elapsed()).toBe(650);
  });

  it('算数は順番に式を選び、等号の後の数字の数で待ち時間が変わる', async () => {
    const { fx, elapsed } = clock();
    const look: SkillLook = {
      style: 'equation',
      kind: 'attack',
      extra: null,
      equations: ['1＋1＝2', '3×4＝12'],
    };
    await fx.charge(true);
    await fx.subjectFinish(look);
    expect(elapsed()).toBe(460 + 4 * 70 + 2 * 140 + 480);
    await fx.charge(true);
    await fx.subjectFinish(look);
    expect(elapsed()).toBe(2 * (460 + 4 * 70 + 480) + 3 * 140);
  });

  it('かぞえぎりは式と等号のない数字を交互に使う', async () => {
    const { fx, elapsed } = clock();
    const look: SkillLook = {
      style: 'equation',
      kind: 'attack',
      extra: null,
      equations: ['100', '50＋50＝100'],
    };
    await fx.charge(true);
    await fx.subjectFinish(look);
    const first = 460 + 6 * 70 + 3 * 140 + 480;
    expect(elapsed()).toBe(first);
    await fx.charge(true);
    await fx.subjectFinish(look);
    expect(elapsed()).toBe(first + 460 + 3 * 70 + 480);
  });
});
