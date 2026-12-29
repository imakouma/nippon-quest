// @vitest-environment jsdom
import { h, render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { setDictionary } from '../../src/ui/i18n';
import { showLearningRewardNotice } from '../../src/ui/learningRewardNotice';
import { QuestionFrame } from '../../src/ui/QuestionFrame';

function questionLayer() {
  vi.useFakeTimers();
  setDictionary(ja);
  const layer = document.createElement('div');
  layer.id = 'ui-layer';
  const hud = document.createElement('div');
  layer.append(hud);
  document.body.append(layer);
  return {
    layer,
    notice: () => layer.querySelector('.nq-learning-reward')?.textContent,
    ask: (embedded = false) =>
      render(h(QuestionFrame, { title: 'もんだい', host: document.createElement('div'), embedded }), hud),
    close: () => render(null, hud),
  };
}

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('学習素材の獲得通知', () => {
  it('町の室内を出るまで待ち、タイトルに戻った場合は別のセーブに通知を持ち越さない', async () => {
    const { layer, notice } = questionLayer();
    const room = document.createElement('dialog');
    room.open = true;
    document.body.append(room);
    showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
    expect(notice()).toBeUndefined();
    room.remove();
    await Promise.resolve();
    expect(notice()).toContain('3もん');
    layer.insertAdjacentHTML(
      'beforeend',
      '<div class="nq-root-title"><div class="nq-title-menu"></div></div>',
    );
    await Promise.resolve();
    layer.querySelector('.nq-root-title')!.remove();
    await Promise.resolve();
    expect(notice()).toBeUndefined();
  });

  it('コンボとHPを避ける空きがない時間は、拡大された画面でも通知時間に含めない', () => {
    const { layer, notice } = questionLayer();
    Object.defineProperty(layer, 'offsetHeight', { value: 540 });
    layer.getBoundingClientRect = () => new DOMRect(20, 50, 480, 270);
    layer.insertAdjacentHTML(
      'beforeend',
      '<div class="nq-combo"></div><div class="orchard-plates"><div class="status"></div></div>',
    );
    const combo = layer.querySelector('.nq-combo')!;
    const hp = layer.querySelector('.status')!;
    combo.getBoundingClientRect = () => new DOMRect(236, 57, 48, 26);
    hp.getBoundingClientRect = () => new DOMRect(180, 85, 90, 230);
    showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
    const host = layer.querySelector<HTMLElement>('.nq-learning-reward')!;
    host.getBoundingClientRect = () => new DOMRect(170, 59, 180, 50);
    vi.advanceTimersByTime(5_000);
    expect(host.style.visibility).toBe('hidden');
    hp.getBoundingClientRect = () => new DOMRect(180, 120, 90, 40);
    vi.advanceTimersByTime(32);
    expect(host.style.visibility).toBe('');
    expect(host.style.top).toBe('422px');
    expect(notice()).toContain('3もん');
    vi.advanceTimersByTime(4_000);
    expect(notice()).toBeUndefined();
  });

  it('戦闘ではコンボの横に置き、上下が塞がったらキャラクターのいる中央を使わず待つ', () => {
    const { layer } = questionLayer();
    Object.defineProperty(layer, 'offsetHeight', { value: 540 });
    layer.getBoundingClientRect = () => new DOMRect(20, 50, 480, 270);
    layer.insertAdjacentHTML(
      'beforeend',
      '<div class="nq-battle"><div class="nq-combo"></div><div class="nq-box"></div></div>',
    );
    const combo = layer.querySelector('.nq-combo')!;
    combo.getBoundingClientRect = () => new DOMRect(236, 57, 48, 26);
    layer.querySelector('.nq-box')!.getBoundingClientRect = () => new DOMRect(20, 250, 480, 70);
    showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
    const host = layer.querySelector<HTMLElement>('.nq-learning-reward')!;
    host.getBoundingClientRect = () => new DOMRect(170, 59, 180, 50);
    vi.advanceTimersByTime(32);
    expect(host.style.top).toBe('18px');
    expect(host.style.left).toBe('762px');
    combo.getBoundingClientRect = () => new DOMRect(20, 57, 480, 26);
    vi.advanceTimersByTime(32);
    expect(host.style.visibility).toBe('hidden');
  });

  it.each(['dialogue', 'travel', 'fx', 'title'])(
    '%s の中身が閉じるまで通知の残り時間を保つ',
    async (name) => {
      const { layer, notice } = questionLayer();
      const root = document.createElement('div');
      root.className = 'nq-root-' + name;
      layer.append(root);
      showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
      vi.advanceTimersByTime(1_000);
      root.append(document.createElement('section'));
      await Promise.resolve();
      expect(notice()).toBeUndefined();
      vi.advanceTimersByTime(5_000);
      root.replaceChildren();
      await Promise.resolve();
      vi.advanceTimersByTime(2_999);
      expect(notice()).toContain('3もん');
      vi.advanceTimersByTime(1);
      expect(notice()).toBeUndefined();
    },
  );

  it.each([
    'nq-menu',
    'nq-banner',
    'nq-pop',
    'nq-result-wrap',
    'nq-dex-celebration',
    'nq-orchard-entrance',
    'nq-loading',
    'orchard-selection',
  ])('%s 中に届いた報酬は重なった画面をすべて閉じてから表示する', async (name) => {
    const { layer, notice, ask, close } = questionLayer();
    const panel = document.createElement('div');
    panel.className = name;
    layer.append(panel);
    showLearningRewardNotice(layer, { earned: 1, reasons: ['mastery'] });
    expect(notice()).toBeUndefined();
    ask();
    panel.remove();
    await Promise.resolve();
    expect(notice()).toBeUndefined();
    close();
    await Promise.resolve();
    expect(notice()).toContain('ときかた');
  });

  it('宿屋で会話の合間に暗転しても、フィールドの操作再開まで待つ', async () => {
    const { layer, notice } = questionLayer();
    const game = document.createElement('div');
    game.id = 'game-root';
    game.innerHTML = '<canvas data-input-ready="false"></canvas>';
    document.body.append(game);
    layer.insertAdjacentHTML('beforeend', '<div class="nq-fhud"></div>');
    showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
    expect(notice()).toBeUndefined();
    game.querySelector('canvas')!.dataset.inputReady = 'true';
    await Promise.resolve();
    expect(notice()).toContain('3もん');
  });

  it('13個の技の成長は画面に収まる件数ずつ順番に出し、個数を重複させない', () => {
    const { layer, notice } = questionLayer();
    const skills = Array.from({ length: 13 }, (_, i) => ({ name: 'わざ' + i, level: 2, learned: false }));
    showLearningRewardNotice(layer, { earned: 1, reasons: ['mastery'], skills });
    const pages: string[] = [];
    while (notice() && pages.length < 15) {
      pages.push(notice()!);
      vi.advanceTimersByTime(4_000);
    }
    expect(pages.every((p) => (p.match(/「/g) ?? []).length <= 2)).toBe(true);
    expect(pages.join('').match(/わざ\d+/g)).toEqual(skills.map((s) => s.name));
    expect(pages.join('').match(/かけら/g)).toHaveLength(1);
    expect(notice()).toBeUndefined();
  });

  it('次の問題を開くと通知を止め、閉じてから残り時間と次の報酬を順に表示する', () => {
    const { layer, notice, ask, close } = questionLayer();
    showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
    vi.advanceTimersByTime(1_500);
    ask();
    expect(notice()).toBeUndefined();
    showLearningRewardNotice(layer, { earned: 1, reasons: ['mastery'] });
    vi.advanceTimersByTime(30_000);
    expect(notice()).toBeUndefined();
    close();
    expect(notice()).toContain('まちがいを 3もん なおした！');
    vi.advanceTimersByTime(2_499);
    expect(notice()).toContain('まちがいを');
    vi.advanceTimersByTime(1);
    expect(notice()).toContain('ときかたが');
    vi.advanceTimersByTime(4_000);
    expect(notice()).toBeUndefined();
  });

  it('問題を開いた後に届いた報酬は、連続出題を終えてから表示する', () => {
    const { layer, notice, ask, close } = questionLayer();
    ask();
    showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
    ask();
    expect(notice()).toBeUndefined();
    vi.advanceTimersByTime(5_000);
    close();
    expect(notice()).toContain('まなびの かけら +1');
    vi.advanceTimersByTime(4_000);
    expect(notice()).toBeUndefined();
  });

  it('埋め込みの問題見本は通知を止めない', () => {
    const { layer, notice, ask, close } = questionLayer();
    ask(true);
    showLearningRewardNotice(layer, { earned: 1, reasons: ['correction'] });
    expect(notice()).toContain('まちがいを');
    close();
    vi.advanceTimersByTime(4_000);
    expect(notice()).toBeUndefined();
  });

  it('獲得理由と個数をルビ付きで読み上げ可能な通知にする', () => {
    vi.useFakeTimers();
    setDictionary(ja);
    const layer = document.createElement('div');
    document.body.append(layer);

    showLearningRewardNotice(layer, { earned: 2, reasons: ['mastery', 'correction'] });

    const notice = layer.querySelector('[role="status"]');
    expect(notice?.textContent).toContain('ときかたが 身みについてきた！');
    expect(notice?.textContent).toContain('まちがいを 3もん なおした！');
    expect(notice?.textContent).toContain('まなびの かけら +2');
    expect(notice?.querySelector('ruby')).not.toBeNull();
    vi.advanceTimersByTime(4_000);
    expect(layer.querySelector('[role="status"]')).toBeNull();
  });
});
