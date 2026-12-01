// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { setDictionary } from '../../src/ui/i18n';
import { showLearningRewardNotice } from '../../src/ui/learningRewardNotice';

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('学習素材の獲得通知', () => {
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
