// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RoadmapNode } from '../../src/shared/menuModel';
import { RoadmapEntry } from '../../src/ui/field/RoadmapEntry';
import { setDictionary, type I18nDict } from '../../src/ui/i18n';

vi.mock('../../src/ui/PixelIcon', () => ({ PixelIcon: () => null }));
beforeAll(() => setDictionary(JSON.parse(readFileSync('content/i18n/ja.json', 'utf8')) as I18nDict));
afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
});

function node(id: string, subject: string, lastStudiedAt?: number): RoadmapNode {
  return {
    id,
    name: id,
    subject,
    subjectLabel: subject,
    grade: 1,
    mastery: 0,
    attempts: 1,
    retention: 0,
    prerequisiteIds: [],
    x: 0,
    y: 0,
    visibility: 'revealed',
    state: 'open',
    lastStudiedAt,
  };
}

describe('学習メニュー入口', () => {
  it('学習履歴があっても再開ボタンは表示せず、解放済みの教科を開ける', () => {
    const onOpen = vi.fn();
    act(() =>
      render(
        <RoadmapEntry
          nodes={[
            node('old', 'kokugo', 10),
            node('recent', 'sansu', 20),
            node('locked', 'rika', 30),
            { ...node('unavailable', 'sansu', 40), state: 'locked' },
          ]}
          available={new Set(['kokugo', 'sansu'])}
          onOpen={onOpen}
        />,
        document.body,
      ),
    );
    expect(document.querySelector<HTMLButtonElement>('.nq-learning-book-rika')?.disabled).toBe(true);
    expect(document.querySelector('.nq-learning-continue')).toBeNull();
    act(() => document.querySelector<HTMLButtonElement>('.nq-learning-book-kokugo')!.click());
    expect(onOpen).toHaveBeenCalledWith('kokugo', 1);
  });
  it('学習履歴がなければ「前回のつづき」を表示しない', () => {
    act(() =>
      render(
        <RoadmapEntry nodes={[node('first', 'sansu')]} available={new Set(['sansu'])} onOpen={() => {}} />,
        document.body,
      ),
    );
    expect(document.querySelector('.nq-learning-continue')).toBeNull();
  });
});
