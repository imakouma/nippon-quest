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
  await vi.waitFor(() => expect(stage.cue).toHaveBeenCalledWith('fairy'));
  await advanceLine();
  expect(stage.cue).toHaveBeenLastCalledWith('hero');
  expect(stage.mount).toHaveBeenCalledTimes(1);
  expect(stage.mount).toHaveBeenCalledWith(document.querySelector('canvas'), props.appearance);
  await act(() => render(null, document.body));
  expect(stage.dispose).toHaveBeenCalledTimes(1);
});

it('専用絵を優先し、読み込めなかった場面だけを3Dで補う', async () => {
  await act(() =>
    render(
      <CutsceneOverlay {...props} kind="opening" illustrations={['one.webp', 'two.webp']} />,
      document.body,
    ),
  );
  const image = document.querySelector('img')!;
  expect(image.getAttribute('src')).toBe('one.webp');
  expect(document.querySelector('canvas')).toBeNull();
  await act(() => {
    image.dispatchEvent(new Event('error'));
  });
  await vi.waitFor(() => expect(stage.mount).toHaveBeenCalledTimes(1));
  await advanceLine();
  expect(document.querySelector('img')?.getAttribute('src')).toBe('two.webp');
  expect(stage.dispose).toHaveBeenCalledTimes(1);
});
