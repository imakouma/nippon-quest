import { makeGrid, outline, put, toCanvas } from '../grid';
import { NQ } from '../palette';

/** ロゴの下の飾り線（ひし形つき） */
export function ornamentArt(): HTMLCanvasElement {
  const w = 96;
  const g = makeGrid(w, 5);
  for (let x = 6; x < w - 6; x++) {
    put(g, x, 2, NQ.gold);
    put(g, x, 3, NQ.ochre);
  }
  const diamond = (cx: number, s: number) => {
    for (let dy = -s; dy <= s; dy++)
      for (let dx = -(s - Math.abs(dy)); dx <= s - Math.abs(dy); dx++)
        put(g, cx + dx, 2 + dy, dy < 0 ? NQ.cream : NQ.gold);
  };
  diamond(Math.floor(w / 2), 2);
  diamond(4, 1);
  diamond(w - 5, 1);
  outline(g, NQ.ink);
  return toCanvas(g);
}

/**
 * ドットフォントの文字をマス目に写してロゴにする。bands は上から順の帯の色、shadow は右下のかげの色。
 * 12px で描くので、1 ドットがちょうど 1 マスになる（フォントの読み込みを待ってから呼ぶこと）。
 */
export function textLogo(text: string, font: string, bands: string[], shadow: string): HTMLCanvasElement {
  const probe = document.createElement('canvas');
  const pctx = probe.getContext('2d')!;
  pctx.font = `12px ${font}`;
  probe.width = Math.ceil(pctx.measureText(text).width) + 4;
  probe.height = 18;
  const ctx = probe.getContext('2d')!;
  ctx.font = `12px ${font}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 2, 14);
  const { data, width, height } = ctx.getImageData(0, 0, probe.width, probe.height);
  const on = (x: number, y: number) => (data[(y * width + x) * 4 + 3] ?? 0) > 127;
  let x0 = width;
  let x1 = -1;
  let y0 = height;
  let y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (on(x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return toCanvas(makeGrid(1, 1));
  const gw = x1 - x0 + 1;
  const gh = y1 - y0 + 1;
  const g = makeGrid(gw + 3, gh + 3);
  for (let y = 0; y < gh; y++) {
    const col = bands[Math.min(bands.length - 1, Math.floor((y / gh) * bands.length))]!;
    for (let x = 0; x < gw; x++) if (on(x0 + x, y0 + y)) put(g, x + 1, y + 1, col);
  }
  outline(g, NQ.ink);
  const filled = g.map((row) => row.map((cell) => cell !== null));
  for (let y = 1; y < g.length; y++)
    for (let x = 1; x < g[0]!.length; x++) if (!filled[y]![x] && filled[y - 1]![x - 1]) put(g, x, y, shadow);
  return toCanvas(g);
}
