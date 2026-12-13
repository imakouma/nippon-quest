/**
 * Build the rear view from the monster's own silhouette and flank colours.
 * Preserve detached details and the outer contour while covering the face
 * with stepped shading from the two sides of the body.
 */
export function monsterRearArt(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(source, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;

  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    let start = 0;
    while (start < width) {
      if (data[row + start * 4 + 3]! < 128) {
        start++;
        continue;
      }
      let end = start + 1;
      while (end < width && data[row + end * 4 + 3]! >= 128) end++;
      const span = end - start;
      if (span >= width * 0.2 && span >= 7) {
        const edge = Math.max(2, Math.floor(span * 0.16));
        const left = data.slice(row + (start + edge) * 4, row + (start + edge) * 4 + 3);
        const right = data.slice(row + (end - edge - 1) * 4, row + (end - edge - 1) * 4 + 3);
        for (let x = start + edge; x < end - edge; x++) {
          const shade = Math.round(((x - start) / (span - 1)) * 4) / 4;
          const offset = row + x * 4;
          for (let channel = 0; channel < 3; channel++)
            data[offset + channel] = left[channel]! * (1 - shade) + right[channel]! * shade;
        }
      }
      start = end;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}
