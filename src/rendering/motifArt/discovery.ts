import { Box3, Vector3 } from 'three';
import { modelFor } from '../../../experiments/aomori-3d/architecture';
import { isRegion } from '../../../experiments/aomori-3d/regions';
import { Model, colors as p, seedOf, sides } from '../collection/miniature';
import { motifScene } from './index';
import { diorama } from './diorama';

/** Use the unflattened field model, framed on a terraced display stand. */
export function motifModel(id: string) {
  const key = motifScene({ id });
  if (!key) return;
  const region = key.split('-')[0];
  // These two Iwate markers predate the prefecture prefixes used by the rest of the atlas.
  const marker = key === 'iwate-konjikido' || key === 'iwate-kappabuchi' ? key.slice(6) : key;
  const subject = key === 'diorama' ? diorama(id) : isRegion(region) ? modelFor(marker, region) : undefined;
  if (!subject) return;
  const seed = seedOf(id);
  const m = new Model();
  m.name = id;
  const box = new Box3().setFromObject(subject, true);
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const scale = 3.85 / Math.max(size.x, size.z, size.y * 0.87);
  subject.scale.multiplyScalar(scale);
  subject.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  m.add(subject);
  const water =
    /lake|ko$|jima|umi|kaikyo|kai$|seki|taki|gawa|tazawa|mizu|hama|sendai|iruka|uzushio|bashi|kyo$|hashi|wako|saki|oto$|takachiho|ryuhyo|mutsugoro/.test(
      id,
    );
  const w = Math.max(size.x * scale + 1.013, 3.03),
    d = Math.max(size.z * scale + 0.904, 2.391);
  for (const [color, y, k] of [
    [p.brown, -0.306, 1],
    [p.gold, -0.18, 1.014],
    [water ? p.teal : p.green, -0.09, 1],
    [water ? p.aqua : p.leaf, -0.042, 0.984],
  ] as const) {
    m.post(color, 0, y, 0, 1, y === -0.306 ? 0.236 : 0.085).scale.set(
      w * k,
      y === -0.306 ? 0.236 : 0.085,
      d * k,
    );
  }
  for (const s of sides)
    for (let i = 0; i < 3; i++) {
      const x = (0.245 + i * 0.051) * s * w,
        z = d * (0.321 - 0.054 * i);
      const h = 0.1 + ((seed >>> (i * 5)) % 29) * 0.008;
      m.oval(
        water ? p.ice : i === 0 ? p.lime : p.forest,
        x,
        water ? 0.001 : h * 0.31,
        z,
        water ? h * 1.9 : 0.35,
        water ? 0.047 : h,
        0.233,
      );
    }
  // Give repeated coastal landmarks their own shore, wave and cloud silhouettes.
  if (water) {
    const count = 2 + (seed % 4);
    for (let i = 0; i < count; i++) {
      const x = w * (-0.25 + (0.45 * i) / count),
        z = d * (0.344 + 0.047 * Math.sin(i + seed));
      m.oval(i % 2 ? p.ice : p.paper, x, 0.041, z, 0.24 + 0.17 * Math.sin(seed + i), 0.06, 0.096);
    }
  }
  return m;
}
