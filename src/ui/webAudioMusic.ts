// WebKitではHTMLAudioElementの再生開始で画面の処理まで止まることがある。
// 効果音と同じ出力へ非同期に読み込み、停止中は再生位置だけを残す。
export class WebAudioMusic extends EventTarget {
  private readonly gain: GainNode;
  private source: AudioBufferSourceNode | null = null;
  private loading: AbortController | null = null;
  private offset = 0;
  private startedAt = 0;
  ended = false;

  constructor(
    private readonly context: AudioContext,
    private readonly url: string,
    readonly loop: boolean,
  ) {
    super();
    this.gain = context.createGain();
    this.gain.connect(context.destination);
  }

  get volume(): number {
    return this.gain.gain.value;
  }
  set volume(value: number) {
    this.gain.gain.value = value;
  }
  get paused(): boolean {
    return !this.loading && !this.source;
  }
  get pending(): boolean {
    return this.loading !== null;
  }
  get currentTime(): number {
    if (!this.source?.buffer) return this.offset;
    const elapsed = this.offset + this.context.currentTime - this.startedAt;
    const duration = this.source.buffer.duration;
    return this.loop ? elapsed % duration : Math.min(elapsed, duration);
  }
  set currentTime(value: number) {
    const buffer = this.source?.buffer;
    this.offset = value;
    this.ended = false;
    if (buffer) {
      this.stopSource();
      this.startSource(buffer);
    }
  }

  async play(): Promise<void> {
    if (!this.paused) return;
    const request = new AbortController();
    this.loading = request;
    try {
      // 操作中に再生許可を求める。許可待ちでも通信を先に進められる。
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      const response = await fetch(this.url, { signal: request.signal });
      if (!response.ok) throw new Error(`BGM HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      if (request.signal.aborted) return;
      const buffer = await this.context.decodeAudioData(bytes);
      // デコード自体は取り消せないため、曲の切替後に完了しても鳴らさない。
      if (!request.signal.aborted) this.startSource(buffer);
    } finally {
      if (this.loading === request) this.loading = null;
    }
  }

  pause(): void {
    this.loading?.abort();
    this.loading = null;
    this.offset = this.currentTime;
    this.stopSource();
  }

  private startSource(buffer: AudioBuffer): void {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = this.loop;
    source.connect(this.gain);
    source.onended = () => {
      if (source !== this.source) return;
      source.disconnect();
      this.source = null;
      this.ended = true;
      this.dispatchEvent(new Event('ended'));
    };
    this.startedAt = this.context.currentTime;
    source.start(0, this.offset);
    this.source = source;
  }

  private stopSource(): void {
    if (!this.source) return;
    this.source.onended = null;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }
}
