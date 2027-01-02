/**
 * Canvas の上に DOM オーバーレイを重ね、canvas と同じ矩形・同じ拡大率に追従させる。
 * 文章はすべてこちら側で描く（ふりがな・読み上げ・タッチ操作のため／docs/01 §5）。
 */
export const STAGE_W = 960;
export const STAGE_H = 540;
export const TOUCH_SCREEN = '(pointer: coarse) and (hover: none)';

export function attachOverlay(
  gameRoot: HTMLElement,
  layer: HTMLElement,
  fitCanvas?: (width: number, height: number) => void,
): () => void {
  const touch = window.matchMedia(TOUCH_SCREEN);
  let canvas: HTMLCanvasElement | null = null;
  const sync = (): boolean => {
    // Phaser may resize the canvas a frame after the viewport rotates.
    if (!canvas) {
      canvas = gameRoot.querySelector('canvas');
      if (canvas) {
        ro.observe(canvas);
        // 素早い回転では幅が元に戻り、Phaser の中央寄せの余白だけが後から変わる。
        positionObserver.observe(canvas, { attributes: true, attributeFilter: ['style'] });
      }
    }
    if (!canvas) return false;
    const r = canvas.getBoundingClientRect();
    const scale = r.width / STAGE_W;
    if (!scale) return false;
    // 入力座標と問題枠は16:9のまま。PCの3D背景とHUDだけ上下に広げる。
    const bounds = touch.matches ? r : gameRoot.getBoundingClientRect();
    layer.style.setProperty('--nq-extend-top', `${Math.max(0, r.top - bounds.top) / scale}px`);
    layer.style.setProperty('--nq-extend-bottom', `${Math.max(0, bounds.bottom - r.bottom) / scale}px`);
    layer.style.left = `${r.left}px`;
    layer.style.top = `${r.top}px`;
    layer.style.transform = `scale(${scale})`;
    return true;
  };
  const positionObserver = new MutationObserver(sync);
  const ro = new ResizeObserver((entries) => {
    const bounds = entries.find((entry) => entry.target === gameRoot)?.contentRect;
    if (bounds?.width && bounds.height && canvas) {
      // On iOS the orientation event can precede layout. Phaser then centers
      // the previous canvas size inside the new viewport until another resize.
      const width = Math.min(bounds.width, (bounds.height * STAGE_W) / STAGE_H);
      if (Math.abs(canvas.getBoundingClientRect().width - width) > 1)
        fitCanvas?.(bounds.width, bounds.height);
    }
    sync();
  });
  ro.observe(gameRoot);
  touch.addEventListener('change', sync);
  window.addEventListener('resize', sync);
  window.addEventListener('orientationchange', sync);
  // Phaser の canvas が非同期で追加される場合だけ DOM の変更を監視し、発見後すぐ停止する。
  const observer = new MutationObserver(() => {
    if (sync()) observer.disconnect();
  });
  if (!sync()) observer.observe(gameRoot, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    positionObserver.disconnect();
    ro.disconnect();
    touch.removeEventListener('change', sync);
    window.removeEventListener('resize', sync);
    window.removeEventListener('orientationchange', sync);
  };
}

/** 英語だけの 文（英単語・アルファベット）は 英語の 声で、それ以外は 日本語の 声で 読む */
export const speechLang = (text: string): 'en-US' | 'ja-JP' =>
  /[A-Za-z]/.test(text) && /^[\x20-\x7E]+$/.test(text) ? 'en-US' : 'ja-JP';

/** 読み上げ（Web Speech API）。低学年向け。使えない環境では黙って何もしない */
export function createSpeaker(): (text: string) => void {
  return (text: string) => {
    try {
      const s = window.speechSynthesis;
      if (!s) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = speechLang(text);
      u.rate = u.lang === 'en-US' ? 0.8 : 0.95;
      s.cancel();
      s.speak(u);
    } catch {
      /* 読み上げ非対応環境は無視 */
    }
  };
}
