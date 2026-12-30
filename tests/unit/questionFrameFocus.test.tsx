// @vitest-environment jsdom
import { h, render } from 'preact';
import { afterEach, expect, it } from 'vitest';
import { QuestionFrame } from '../../src/ui/QuestionFrame';

const root = document.createElement('div');
afterEach(() => {
  render(null, root);
  document.body.replaceChildren();
});

function openQuestion(embedded = false, host = document.createElement('div')) {
  const skill = document.createElement('button');
  document.body.append(skill, root);
  skill.focus();
  render(h(QuestionFrame, { host, title: 'もんだい', embedded }), root);
  return { skill, host };
}

it('描画済みなら読み上げや無効な選択肢を飛ばし、最初の回答へ直接移る', () => {
  const host = document.createElement('div');
  host.innerHTML =
    '<button class="nq-btn nq-btn-speak"></button><button class="nq-choice" disabled></button><button class="nq-choice"></button>';
  openQuestion(false, host);
  expect(document.activeElement).toBe(host.lastElementChild);
});

it('次のフレームを待たず問題枠に移り、画像の読み込み後に回答へ移る', async () => {
  const { host } = openQuestion();
  expect(document.activeElement).toBe(root.querySelector('[role="dialog"]'));
  const answer = document.createElement('button');
  answer.className = 'nq-choice';
  host.append(answer);
  await Promise.resolve();
  expect(document.activeElement).toBe(answer);
});

it('埋め込みの問題は表示元のフォーカスを奪わない', () => {
  const { skill } = openQuestion(true);
  expect(document.activeElement).toBe(skill);
});

it('閉じたあとも表示元が残っていればフォーカスを戻す', () => {
  const { skill } = openQuestion();
  render(null, root);
  expect(document.activeElement).toBe(skill);
});

it('決定キーの長押しで回答ボタンを押さず、次の押し直しは受け付ける', () => {
  const { host } = openQuestion();
  const answer = document.createElement('button');
  host.append(answer);
  const press = (repeat: boolean) =>
    answer.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', repeat, bubbles: true, cancelable: true }),
    );
  expect(press(true)).toBe(false);
  expect(press(false)).toBe(true);
});
