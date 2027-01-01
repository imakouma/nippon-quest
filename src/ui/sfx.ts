/**
 * 効果音（木やガラスの響きを重ねた操作音と、先読みする探索・戦闘の単発音源）。
 * 音源は assets/audio/se/<name>.mp3。再生ごとにfetchせず、読込待ちの遅延再生も行わない。
 * 再生できない環境（AudioContext 非対応・自動再生制限）では黙って何もしない。
 */
export type SfxName =
  | 'blip'
  | 'move'
  | 'select'
  | 'back'
  | 'hit'
  | 'crit'
  | 'hurt'
  | 'heal'
  | 'buff'
  | 'miss'
  | 'ko'
  | 'run'
  | 'victory'
  | 'defeat'
  | 'combo'
  | 'encounter'
  | 'scan'
  | 'recruit'
  | 'discover'
  | 'stamp'
  | 'warp'
  | 'bump'
  | 'step-grass'
  | 'step-sand'
  | 'step-stone'
  | 'step-water'
  | 'door'
  | 'chest'
  | 'slash';

// 周波数 (Hz)、余韻を含む長さ (秒)、相対音量。周波数 0 は空気音。
function layer(hz: number, duration: number, level: number, { at = 0, to = hz, attack = 0.005 } = {}) {
  return { hz, duration, level, at, to, attack };
}

const SOUNDS: Partial<Record<SfxName, ReturnType<typeof layer>[]>> = {
  // 文字とカーソルは短い木の音。決定と戻るは高さと余韻で区別する。
  blip: [layer(385, 0.051, 0.13, { to: 310 }), layer(973, 0.031, 0.035)],
  move: [layer(552, 0.078, 0.27, { to: 485 }), layer(1284, 0.042, 0.07)],
  select: [layer(782, 0.22, 0.46), layer(1594, 0.085, 0.1), layer(1173, 0.18, 0.22, { at: 0.031 })],
  back: [layer(470, 0.16, 0.36, { to: 370 }), layer(938, 0.08, 0.085)],
  // 戦闘音源が未読込・欠損のときだけ使う。
  hit: [layer(0, 0.1, 0.8), layer(214, 0.13, 0.67, { to: 80 })],
  crit: [layer(0, 0.17, 0.88), layer(379, 0.21, 0.76, { to: 68 }), layer(1420, 0.2, 0.22, { at: 0.045 })],
  hurt: [layer(0, 0.15, 0.6), layer(176, 0.2, 0.56, { to: 63 })],
  slash: [layer(0, 0.14, 0.72, { attack: 0.03 }), layer(1060, 0.1, 0.17, { to: 252 })],
  heal: [
    layer(526, 0.42, 0.3),
    layer(794, 0.36, 0.27, { at: 0.04 }),
    layer(1052, 0.48, 0.21, { at: 0.065 }),
    layer(2198, 0.15, 0.06, { at: 0.07 }),
  ],
  // 成功の合図は明るい残響、失敗時は柔らかな低音。
  buff: [layer(435, 0.32, 0.38, { to: 666 }), layer(865, 0.33, 0.13, { to: 1310, at: 0.028 })],
  miss: [layer(294, 0.16, 0.34, { to: 218 }), layer(581, 0.092, 0.09, { to: 430 })],
  ko: [layer(0, 0.35, 0.5), layer(232, 0.44, 0.63, { to: 47 })],
  run: [layer(0, 0.16, 0.52), layer(0, 0.18, 0.37, { at: 0.105 }), layer(370, 0.22, 0.12, { to: 180 })],
  victory: [
    layer(392, 0.72, 0.42),
    layer(589, 0.65, 0.3, { at: 0.025 }),
    layer(987, 0.57, 0.21, { at: 0.075 }),
    layer(1583, 0.39, 0.105, { at: 0.115 }),
  ],
  defeat: [
    layer(264, 0.65, 0.32, { to: 193, attack: 0.04 }),
    layer(393, 0.52, 0.19, { to: 287, attack: 0.04 }),
  ],
  combo: [layer(880, 0.28, 0.41), layer(1318, 0.24, 0.26, { at: 0.043 }), layer(1812, 0.13, 0.08)],
  encounter: [
    layer(0, 0.35, 0.67, { attack: 0.09 }),
    layer(93, 0.45, 0.73, { to: 234 }),
    layer(431, 0.3, 0.21, { at: 0.075, to: 160 }),
  ],
  scan: [layer(846, 0.24, 0.24, { to: 1280 }), layer(1316, 0.29, 0.14, { at: 0.106 })],
  recruit: [
    layer(492, 0.48, 0.42),
    layer(742, 0.52, 0.28, { at: 0.035 }),
    layer(995, 0.47, 0.21, { at: 0.08 }),
  ],
  discover: [
    layer(658, 0.53, 0.39),
    layer(987, 0.43, 0.25, { at: 0.048 }),
    layer(2014, 0.27, 0.08, { at: 0.07 }),
  ],
  stamp: [layer(0, 0.072, 0.4), layer(241, 0.17, 0.58, { to: 126 }), layer(726, 0.13, 0.12, { at: 0.03 })],
  warp: [
    layer(0, 0.48, 0.48, { attack: 0.15 }),
    layer(264, 0.55, 0.33, { to: 987, attack: 0.085 }),
    layer(555, 0.56, 0.16, { at: 0.055, to: 1420, attack: 0.12 }),
  ],
  bump: [layer(166, 0.113, 0.46, { to: 95 }), layer(425, 0.05, 0.1)],
};

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let volume = 0.5;
let muted = false;
const lastPlayed = new Map<SfxName, number>();
const repeatGap: Partial<Record<SfxName, number>> = { move: 0.055, blip: 0.125, bump: 0.15 };

const FIELD_SOUNDS: Partial<Record<SfxName, number>> = {
  'step-grass': 0.3,
  'step-sand': 0.3,
  'step-stone': 0.25,
  'step-water': 0.25,
  door: 0.55,
  chest: 0.6,
};
const BATTLE_SOUNDS: Partial<Record<SfxName, number>> = {
  slash: 0.25,
  hit: 0.38,
  crit: 0.4,
  hurt: 0.34,
  heal: 0.35,
};
const FILE_SOUNDS: Partial<Record<SfxName, number>> = { ...FIELD_SOUNDS, ...BATTLE_SOUNDS };
const samples = new Map<SfxName, AudioBuffer>();
const loading = new Map<SfxName, Promise<void>>();
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

function loadSample(name: SfxName): Promise<void> {
  const pending = loading.get(name);
  if (pending) return pending;
  const a = getGameAudioContext();
  if (!a) return Promise.resolve();
  const promise = fetch(`${base}/assets/audio/se/${name}.mp3`)
    .then(async (response) => {
      if (!response.ok) return;
      const buffer = await a.decodeAudioData(await response.arrayBuffer());
      samples.set(name, buffer);
    })
    .catch(() => undefined);
  loading.set(name, promise);
  return promise;
}

export async function preloadFieldSfx(): Promise<void> {
  await Promise.all((Object.keys(FIELD_SOUNDS) as SfxName[]).map(loadSample));
}

export async function prepareBattleSfx(v: number): Promise<void> {
  setSfxVolume(v);
  await Promise.all((Object.keys(BATTLE_SOUNDS) as SfxName[]).map(loadSample));
}

export function setSfxVolume(v: number): void {
  volume = Math.min(1, Math.max(0, v));
}
export function setSfxMuted(m: boolean): void {
  muted = m;
}
export function isSfxMuted(): boolean {
  return muted;
}

/** BGMと効果音で端末の出力と再生許可を共有する。 */
export function getGameAudioContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    // ノイズ用バッファは決定論的な LCG で作る（乱数直呼び禁止のため）
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // 高域を抑えた風の音を一度だけ生成し、ワープや衝撃の下地にする。
    const smoothing = 1 - Math.exp((-2 * Math.PI * 1350) / ctx.sampleRate);
    let filtered = 0;
    let seed = 1234567;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      filtered += smoothing * ((seed / 0x7fffffff) * 2 - 1 - filtered);
      data[i] = filtered;
    }
    noise = buf;
  } catch {
    ctx = null;
  }
  return ctx;
}

// セーブ待ちの間に操作済みの場合、後から作った出力の再生許可が次の操作まで保留されることがある。
export function resumeGameAudio(): void {
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => undefined);
}

export function playSfx(name: SfxName): void {
  if (muted || volume <= 0) return;
  const a = getGameAudioContext();
  if (!a) return;
  resumeGameAudio();
  const t0 = a.currentTime + 0.01;
  const gap = repeatGap[name];
  if (gap) {
    if (t0 - (lastPlayed.get(name) ?? -Infinity) < gap) return;
    lastPlayed.set(name, t0);
  }
  const sampleVolume = FILE_SOUNDS[name];
  if (sampleVolume !== undefined) {
    const buffer = samples.get(name);
    if (!buffer) {
      void loadSample(name);
    } else {
      const gain = a.createGain();
      gain.gain.value = volume * sampleVolume;
      gain.connect(a.destination);
      const source = a.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
      source.start(t0);
      return;
    }
  }
  for (const { hz, duration, at, level, to, attack } of SOUNDS[name] ?? []) {
    const start = t0 + at;
    const end = start + duration;
    const gain = a.createGain();
    // 発音時・停止時のクリックを防ぐ。音量が小さくても減衰の向きは変わらない。
    const peak = 0.15 * volume * level;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(peak * 0.004, end - 0.004);
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(a.destination);
    let source: AudioScheduledSourceNode;
    if (hz === 0) {
      const src = a.createBufferSource();
      src.buffer = noise;
      source = src;
    } else {
      const osc = a.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, start);
      if (to !== hz) osc.frequency.exponentialRampToValueAtTime(to, end);
      source = osc;
    }
    source.connect(gain);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(start);
    source.stop(end);
  }
}
