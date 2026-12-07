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
  it('未解放の教科を選べず、最後に学んだ単元の続きを開く', () => {
    const onOpen = vi.fn();
    const onContinue = vi.fn();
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
          onContinue={onContinue}
        />,
        document.body,
      ),
    );
    expect(document.querySelector<HTMLButtonElement>('.nq-learning-book-rika')?.disabled).toBe(true);
    act(() => document.querySelector<HTMLButtonElement>('.nq-learning-continue')!.click());
    expect(onContinue).toHaveBeenCalledWith('recent');
    act(() => document.querySelector<HTMLButtonElement>('.nq-learning-book-kokugo')!.click());
    expect(onOpen).toHaveBeenCalledWith('kokugo', 1);
  });
  it('同時刻では先に並ぶ単元を選び、学年を切り替えても履歴を再検索しない', () => {
    const onContinue = vi.fn();
    const timestamps = [10, 30, 20, 30, 40];
    let reads = 0;
    let subjectReads = 0;
    const nodes = timestamps.map((time, index): RoadmapNode => ({
      ...node(`unit-${index}`, 'sansu'),
      get subject() {
        subjectReads++;
        return 'sansu';
      },
      grade: index === 0 ? 2 : 1,
      state: index === 4 ? 'locked' : 'open',
      get lastStudiedAt() {
        reads++;
        return time;
      },
    }));
    const available = new Set(['sansu']);
    act(() =>
      render(
        <RoadmapEntry nodes={nodes} available={available} onOpen={() => {}} onContinue={onContinue} />,
        document.body,
      ),
    );
    expect(reads).toBe(nodes.length);
    const cover = () => document.querySelector('.nq-learning-book-sansu .nq-learning-meter-count');
    expect(cover()?.textContent).toBe('0 / 1');
    subjectReads = 0;
    act(() => document.querySelector<HTMLButtonElement>('.nq-learning-stacked-spine')!.click());
    expect(cover()?.textContent).toBe('0 / 4');
    expect(subjectReads).toBe(0);
    expect(reads).toBe(nodes.length);
    act(() => document.querySelector<HTMLButtonElement>('.nq-learning-continue')!.click());
    expect(onContinue).toHaveBeenCalledWith('unit-1');
  });

  it('フォーカスした背表紙を選ぶと新しい表紙へフォーカスを移す', () => {
    const onOpen = vi.fn();
    act(() =>
      render(
        <RoadmapEntry
          nodes={[node('first', 'sansu'), { ...node('second', 'sansu'), grade: 2 }]}
          available={new Set(['sansu'])}
          onOpen={onOpen}
          onContinue={() => {}}
        />,
        document.body,
      ),
    );
    const spine = document.querySelector<HTMLButtonElement>('.nq-learning-stacked-spine')!;
    spine.focus();
    act(() => spine.click());
    const cover = document.querySelector<HTMLButtonElement>('.nq-learning-book-sansu')!;
    expect(document.activeElement).toBe(cover);
    expect(onOpen).not.toHaveBeenCalled();
    act(() => cover.click());
    expect(onOpen).toHaveBeenCalledExactlyOnceWith('sansu', 1);
  });

  it('学習履歴がなければ「前回のつづき」を表示しない', () => {
    act(() =>
      render(
        <RoadmapEntry
          nodes={[node('first', 'sansu')]}
          available={new Set(['sansu'])}
          onOpen={() => {}}
          onContinue={() => {}}
        />,
        document.body,
      ),
    );
    expect(document.querySelector('.nq-learning-continue')).toBeNull();
  });
});
