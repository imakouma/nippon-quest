import { visiblePixelBounds } from './monsterImageScale';

/** Shade the central face area while keeping the sprite’s contour and outer details. */
export function monsterRearArt(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(source, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  const original = data.slice();
  const bounds = visiblePixelBounds(width, height, (x, y) => original[(y * width + x) * 4 + 3]!);
  const faceTop = bounds.y + Math.floor(bounds.height * 0.18);
  const faceBottom = bounds.y + Math.ceil(bounds.height * 0.73);
  const fade = Math.max(2, Math.round(bounds.height * 0.12));
  const sampleStep = Math.max(1, Math.round(bounds.height * 0.035));

  const sampleSide = (x: number, y: number, channel: number): number => {
    const colors = [-sampleStep, 0, sampleStep]
      .map((delta) => ((y + delta) * width + x) * 4)
      .filter((offset) => original[offset + 3]! >= 128)
      .map((offset) => original[offset + channel]!)
      .sort((a, b) => a - b);
    return colors[Math.floor(colors.length / 2)]!;
  };

  for (let y = faceTop; y < faceBottom; y++) {
    const row = y * width * 4;
    const verticalBlend = Math.min(1, (y - faceTop + 1) / fade, (faceBottom - y) / fade);
    let start = bounds.x;
    const limit = bounds.x + bounds.width;
    while (start < limit) {
      if (original[row + start * 4 + 3]! < 128) {
        start++;
        continue;
      }
      let end = start + 1;
      while (end < limit && original[row + end * 4 + 3]! >= 128) end++;
      const span = end - start;
      if (span >= Math.max(7, bounds.width * 0.34)) {
        const edge = Math.max(2, Math.floor(span * 0.18));
        const left = start + edge;
        const right = end - edge - 1;
        const leftColor = [0, 1, 2].map((channel) => sampleSide(left, y, channel));
        const rightColor = [0, 1, 2].map((channel) => sampleSide(right, y, channel));
        for (let x = left; x <= right; x++) {
          const shade = Math.round(((x - start) / (span - 1)) * 4) / 4;
          const blend = verticalBlend * Math.min(1, (x - left + 1) / 2, (right - x + 1) / 2);
          const offset = row + x * 4;
          for (let channel = 0; channel < 3; channel++) {
            const rear = leftColor[channel]! * (1 - shade) + rightColor[channel]! * shade;
            data[offset + channel] = original[offset + channel]! * (1 - blend) + rear * blend;
          }
        }
      }
      start = end;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}
