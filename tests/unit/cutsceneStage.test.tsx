// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { CutsceneOverlay } from '../../src/ui/cutscene/CutsceneOverlay';

const stage = vi.hoisted(() => ({
  mount: vi.fn(),
  cue: vi.fn(),
  dispose: vi.fn(),
}));
vi.mock('../../src/rendering/storyStage', () => ({
  createStoryStage: stage.mount.mockReturnValue(stage),
}));
vi.mock('../../src/ui/i18n', () => ({ t: (key: string) => key }));
vi.mock('../../src/ui/sfx', () => ({ playSfx: vi.fn() }));
vi.mock('../../src/ui/MichiruPortrait', () => ({ MichiruPortrait: () => null }));

const props = {
  appearance: { hair: 0, cloth: 0, skin: 0 },
  heroName: 'ハル',
  fairyName: 'ミチル',
  lines: [
    { speaker: 'ミチル', text: 'こんにちは' },
    { speaker: 'ハル', text: 'ありがとう' },
  ],
  onComplete: vi.fn(),
};

afterEach(() => {
  render(null, document.body);
  vi.clearAllMocks();
});

async function advanceLine() {
  const next = document.querySelector<HTMLButtonElement>('.nq-cutscene-advance')!;
  await act(() => next.click());
  if (document.querySelector('[data-scene-index="0"]')) await act(() => next.click());
}

it('到着シーンで話者が変わっても3Dの描画先を使い回し、閉じたときに解放する', async () => {
  await act(() => render(<CutsceneOverlay {...props} kind="arrival" />, document.body));
  await vi.waitFor(() => expect(stage.cue).toHaveBeenCalledWith('fairy', undefined, 0));
  expect(document.querySelector('.nq-stage-covers-field')).toBeNull();
  await advanceLine();
  expect(stage.cue).toHaveBeenLastCalledWith('hero', undefined, 1);
  expect(stage.mount).toHaveBeenCalledTimes(1);
  expect(stage.mount).toHaveBeenCalledWith(document.querySelector('canvas'), props.appearance);
  await act(() => render(null, document.body));
  expect(stage.dispose).toHaveBeenCalledTimes(1);
});

it('青森の分岐ごとに同じ3D描画先を使い、画像を読まない', async () => {
  const lines = props.lines.map((line, i) => ({ ...line, shot: i ? 'aomori/19' : 'aomori/16' }));
  await act(() => render(<CutsceneOverlay {...props} lines={lines} kind="opening" />, document.body));
  await vi.waitFor(() => expect(stage.cue).toHaveBeenCalledWith('fairy', 'aomori/16', 0));
  expect(document.querySelector('img')).toBeNull();
  const canvas = document.querySelector('canvas');
  await advanceLine();
  expect(stage.cue).toHaveBeenLastCalledWith('hero', 'aomori/19', 1);
  expect(document.querySelector('canvas')).toBe(canvas);
  expect(canvas?.dataset.shot).toBe('aomori/19');
  expect(stage.mount).toHaveBeenCalledTimes(1);
  expect(stage.dispose).not.toHaveBeenCalled();
});

it('シオリと主人公の発話に合わせ同じ舞台を使い、背後のフィールド更新を止める', async () => {
  const shot = 'journey/town/miyagi';
  const lines = [
    { speaker: 'field.storyHaru', text: '見聞帳', shot },
    { ...props.lines[1]!, shot },
  ];
  await act(() => render(<CutsceneOverlay {...props} lines={lines} kind="arrival" />, document.body));
  await vi.waitFor(() => expect(stage.cue).toHaveBeenCalledWith('shiori', shot, 0));
  expect(document.querySelector('canvas.nq-stage-covers-field')).not.toBeNull();
  await advanceLine();
  expect(stage.cue).toHaveBeenLastCalledWith('hero', shot, 1);
  expect(stage.mount).toHaveBeenCalledTimes(1);
});
