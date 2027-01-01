import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sources: { start: ReturnType<typeof vi.fn>; buffer?: unknown; connect: ReturnType<typeof vi.fn> }[] =
  [];
const oscillatorStarts: string[] = [];
const envelopes: ReturnType<typeof createEnvelope>[] = [];
function createEnvelope() {
  return {
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
}
class FakeAudioContext {
  state = 'running';
  sampleRate = 44100;
  currentTime = 0;
  destination = {};
  createBuffer() {
    return { getChannelData: () => new Float32Array(22050) };
  }
  decodeAudioData = vi.fn(async () => ({ duration: 0.15 }));
  resume = vi.fn(async () => undefined);
  createGain() {
    const gain = createEnvelope();
    envelopes.push(gain);
    return { gain, connect: vi.fn() };
  }
  createOscillator() {
    return {
      type: 'sine',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start() {
        oscillatorStarts.push(this.type);
      },
      stop: vi.fn(),
    };
  }
  createBufferSource() {
    const source = { buffer: undefined, start: vi.fn(), stop: vi.fn(), connect: vi.fn() };
    sources.push(source);
    return source;
  }
}

describe('効果音', () => {
  beforeEach(() => {
    vi.resetModules();
    sources.length = 0;
    oscillatorStarts.length = 0;
    envelopes.length = 0;
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('会話や操作、発見、戦闘の合成音を無音から滑らかに立ち上げて減衰させる', async () => {
    const sfx = await import('../../src/ui/sfx');
    for (const name of [
      'blip',
      'move',
      'select',
      'back',
      'miss',
      'combo',
      'buff',
      'scan',
      'discover',
      'stamp',
      'warp',
      'bump',
      'run',
      'ko',
      'encounter',
      'recruit',
      'victory',
      'defeat',
    ] as const) {
      const before = envelopes.length;
      sfx.playSfx(name);
      expect(envelopes.length, name).toBeGreaterThan(before);
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(new Set(oscillatorStarts)).toEqual(new Set(['sine']));
    for (const gain of envelopes) {
      const [initial, start] = gain.setValueAtTime.mock.calls[0]!;
      const [peak, attack] = gain.linearRampToValueAtTime.mock.calls[0]!;
      const [tail, end] = gain.exponentialRampToValueAtTime.mock.calls[0]!;
      expect(initial).toBe(0);
      expect(attack).toBeGreaterThan(start);
      expect(peak).toBeGreaterThan(tail);
      expect(end).toBeGreaterThan(attack);
    }
  });

  it('連続カーソル移動の音が重ならず、決定音と消音はすぐに反映される', async () => {
    const sfx = await import('../../src/ui/sfx');
    sfx.playSfx('move');
    const first = envelopes.length;
    expect(first).toBeGreaterThan(0);
    sfx.playSfx('move');
    expect(envelopes).toHaveLength(first);
    sfx.playSfx('select');
    expect(envelopes.length).toBeGreaterThan(first);
    const selected = envelopes.length;
    sfx.setSfxMuted(true);
    sfx.playSfx('back');
    sfx.setSfxMuted(false);
    sfx.setSfxVolume(0);
    sfx.playSfx('warp');
    expect(envelopes).toHaveLength(selected);
    sfx.setSfxVolume(0.5);
    Reflect.set(sfx.getGameAudioContext()!, 'currentTime', 0.1);
    sfx.playSfx('move');
    expect(envelopes).toHaveLength(selected + first);
  });

  it('早い操作では出力を作らず、許可待ちや着信中断後は次の操作で再開を試す', async () => {
    const sfx = await import('../../src/ui/sfx');
    const create = vi.spyOn(FakeAudioContext.prototype, 'createBuffer');
    sfx.resumeGameAudio();
    expect(create).not.toHaveBeenCalled();
    const ctx = sfx.getGameAudioContext()!;
    for (const state of ['suspended', 'interrupted', 'running', 'closed']) {
      Reflect.set(ctx, 'state', state);
      sfx.resumeGameAudio();
    }
    expect(ctx.resume).toHaveBeenCalledTimes(2);
    create.mockRestore();
  });

  it('先読み済みの足音を繰り返しても毎歩fetchせず、音量0で鳴らさない', async () => {
    const sfx = await import('../../src/ui/sfx');
    await sfx.preloadFieldSfx();
    expect(fetch).toHaveBeenCalledTimes(6);
    sfx.playSfx('step-grass');
    sfx.playSfx('step-grass');
    expect(fetch).toHaveBeenCalledTimes(6);
    expect(sources).toHaveLength(2);
    sfx.setSfxVolume(0);
    sfx.playSfx('step-grass');
    expect(sources).toHaveLength(2);
  });

  it('読込中に頼まれた足音を、完了後に遅れて鳴らさない', async () => {
    let complete!: (response: unknown) => void;
    const pending = new Promise((resolve) => {
      complete = resolve;
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => pending),
    );
    const sfx = await import('../../src/ui/sfx');
    sfx.playSfx('step-grass');
    complete({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
    await sfx.preloadFieldSfx();
    expect(sources).toHaveLength(0);
  });

  it('音源が取得できない場合も、再生要求は例外を投げない', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false })),
    );
    const sfx = await import('../../src/ui/sfx');
    await expect(sfx.preloadFieldSfx()).resolves.toBeUndefined();
    expect(() => sfx.playSfx('door')).not.toThrow();
    expect(sources).toHaveLength(0);
  });

  it('ミュート中は足音を鳴らさず、解除すると次の一歩から再開する', async () => {
    const sfx = await import('../../src/ui/sfx');
    await sfx.preloadFieldSfx();
    sfx.setSfxMuted(true);
    sfx.playSfx('step-stone');
    expect(sources).toHaveLength(0);
    sfx.setSfxMuted(false);
    sfx.playSfx('step-stone');
    expect(sources).toHaveLength(1);
  });

  it('戦闘用5音源だけを準備し、繰り返し再生や再入場で再取得しない', async () => {
    const sfx = await import('../../src/ui/sfx');
    await sfx.prepareBattleSfx(0.8);
    expect(fetch).toHaveBeenCalledTimes(5);
    expect(
      vi
        .mocked(fetch)
        .mock.calls.map(([url]) => String(url).split('/').at(-1))
        .sort(),
    ).toEqual(['slash.mp3', 'hit.mp3', 'crit.mp3', 'hurt.mp3', 'heal.mp3'].sort());
    for (const sound of ['slash', 'hit', 'crit', 'hurt', 'heal'] as const) sfx.playSfx(sound);
    expect(sources).toHaveLength(5);
    expect(oscillatorStarts).toHaveLength(0);
    await sfx.prepareBattleSfx(0.8);
    expect(fetch).toHaveBeenCalledTimes(5);
    sfx.setSfxVolume(0);
    sfx.playSfx('heal');
    expect(sources).toHaveLength(5);
  });

  it('戦闘音源の取得に失敗しても、既存の合成回復音は鳴る', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false })),
    );
    const sfx = await import('../../src/ui/sfx');
    await sfx.prepareBattleSfx(0.8);
    expect(() => sfx.playSfx('heal')).not.toThrow();
    expect(oscillatorStarts).toHaveLength(4);
    expect(sources).toHaveLength(0);
  });
});
