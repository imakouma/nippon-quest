import { visiblePixelBounds } from '../../rendering/monsterImageScale';
import { PixelIcon } from '../PixelIcon';
import type { BagThing } from './bagTypes';

/** Fit the full visible sprite, including equipped headwear, into the portrait. */
function trimHeroPadding(image: HTMLImageElement) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx || !width || !height) return;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const bounds = visiblePixelBounds(width, height, (x, y) => pixels[(y * width + x) * 4 + 3]!);
  if (bounds.width === width && bounds.height === height) return;
  const sprite = ctx.getImageData(bounds.x, bounds.y, bounds.width, bounds.height);
  canvas.width = bounds.width;
  canvas.height = bounds.height;
  ctx.putImageData(sprite, 0, 0);
  image.src = canvas.toDataURL();
}

export function Pic({ x, size }: { x: BagThing; size: number }) {
  const src = x.kind === 'hero' ? (x.art ?? x.icon) : size > 3 ? (x.art ?? x.icon) : x.icon;
  if (src)
    return (
      <img
        src={src}
        alt=""
        onLoad={x.kind === 'hero' ? (e) => trimHeroPadding(e.currentTarget) : undefined}
      />
    );
  return (
    <PixelIcon
      name={x.kind === 'hero' ? 'hero' : x.kind === 'equip' ? 'cmd-item' : `el-${x.element ?? 'none'}`}
      scale={size}
    />
  );
}
