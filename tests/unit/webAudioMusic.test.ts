import { afterEach, expect, it, vi } from 'vitest';
import { WebAudioMusic } from '../../src/ui/webAudioMusic';
import { createMusicDirector } from '../../src/ui/bgm';
import * as sfx from '../../src/ui/sfx';

function setup(loop = true) {
  const source = () => ({
    loop: false,
    buffer: null as AudioBuffer | null,
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null,
  });
  const sources: ReturnType<typeof source>[] = [];
  const gain = { connect: vi.fn(), disconnect: vi.fn(), gain: { value: 0 } };
  const context = {
    currentTime: 10,
    state: 'suspended',
    resume: vi.fn(async () => undefined),
    decodeAudioData: vi.fn(async () => ({ duration: 60 })),
    createGain: () => gain,
    createBufferSource: () => {
      const node = source();
      sources.push(node);
      return node;
    },
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(new Uint8Array(1))),
  );
  const track = new WebAudioMusic(context as unknown as AudioContext, 'field.mp3', loop);
  return { track, context, gain, sources };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('読み込み中にシーンが変わったら古い曲を即座に取り消す', () => {
  vi.useFakeTimers();
  const { context } = setup();
  vi.stubGlobal('navigator', { vendor: 'Apple Computer, Inc.' });
  vi.stubGlobal('Audio', class {});
  vi.spyOn(sfx, 'getGameAudioContext').mockReturnValue(context as unknown as AudioContext);
  const session = createMusicDirector().start('title', 0.5);
  const request = vi.mocked(fetch).mock.calls[0]![1]!;
  session.change('field');
  expect(request.signal?.aborted).toBe(true);
  expect(fetch).toHaveBeenCalledTimes(2);
  session.stop();
});

it('再生位置をループ内に戻し、一時停止した音源を解放してから続きに戻る', async () => {
  const { track, context, gain, sources } = setup();
  const playing = track.play();
  expect(context.resume).toHaveBeenCalledOnce();
  track.volume = 0.35;
  await playing;
  expect(gain.gain.value).toBeCloseTo(0.35);
  expect(sources[0]!.loop).toBe(true);
  context.currentTime += 75;
  track.pause();
  expect(sources[0]!.stop).toHaveBeenCalledOnce();
  expect(sources[0]!.disconnect).toHaveBeenCalledOnce();
  context.currentTime += 4;
  await track.play();
  expect(sources[1]!.start).toHaveBeenCalledWith(0, 15);
  track.currentTime = 0;
  expect(sources[2]!.start).toHaveBeenCalledWith(0, 0);
});

it('停止前のデコードが後着しても古い曲を鳴らさない', async () => {
  const { track, context, sources } = setup();
  let finish!: (value: { duration: number }) => void;
  context.decodeAudioData.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  const pending = track.play();
  await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalledOnce());
  track.pause();
  await track.play();
  finish({ duration: 60 });
  await pending;
  expect(sources).toHaveLength(1);
  expect(track.paused).toBe(false);
});

it('勝敗の曲は自然終了だけを通知し、再戦時には先頭から流す', async () => {
  const { track, sources } = setup(false);
  const ended = vi.fn();
  track.addEventListener('ended', ended);
  await track.play();
  expect(sources[0]!.loop).toBe(false);
  sources[0]!.onended!();
  expect(ended).toHaveBeenCalledOnce();
  expect(track.paused).toBe(true);
  track.currentTime = 0;
  await track.play();
  expect(sources[1]!.start).toHaveBeenCalledWith(0, 0);
  track.pause();
  expect(ended).toHaveBeenCalledOnce();
});
