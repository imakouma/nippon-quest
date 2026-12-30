import { PixelIcon } from '../PixelIcon';
import { ModelViewer } from '../orchardBattle/ModelViewer';
import { MonsterThumbnail } from '../orchardBattle/MonsterThumbnail';
import type { BagThing } from './bagTypes';

export function Pic({ x, size }: { x: BagThing; size: number }) {
  if (x.kind === 'monster' && x.monsterId)
    return size > 3 ? <ModelViewer id={x.monsterId} mode="card" /> : <MonsterThumbnail id={x.monsterId} />;
  const src = x.kind === 'hero' || size > 3 ? (x.art ?? x.icon) : x.icon;
  if (src) return <img src={src} alt="" />;
  if (x.kind === 'hero') return null;
  return <PixelIcon name={x.kind === 'equip' ? 'cmd-item' : `el-${x.element ?? 'none'}`} scale={size} />;
}
