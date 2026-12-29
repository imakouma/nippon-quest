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
