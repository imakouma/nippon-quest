import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { Scenery } from '../scenery';
import type { DungeonPlan } from './plan';

const sides = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;

/** A low, irregular skirt follows the exposed rock. Leave the middle of even
 * one-tile paths clear, including the space used to open lids and climb stairs. */
export function passageEdges(plan: DungeonPlan, colors: readonly number[], style: 'rock' | 'grove' | 'hall') {
  const rng = createRng('edges:' + plan.id + ':' + plan.secret);
  const parts = new Scenery();
  const hall = style === 'hall';
  const shape = hall ? new T.CylinderGeometry(0.39, 0.5, 1, 8) : new T.DodecahedronGeometry(0.5);
  const reserved = [plan.spawn, plan.boss, ...plan.chests];
  if (plan.event) reserved.push(plan.event);
  const phase = rng.next() * Math.PI * 2;
  for (let z = 0; z < plan.height; z++)
    for (let x = 0; x < plan.width; x++) {
      if (!plan.wall(x, z)) continue;
      for (const [dx, dz] of sides) {
        const px = x + dx,
          pz = z + dz;
        if (!plan.walkable(px, pz) || plan.wall(px, pz)) continue;
        if (reserved.some((p) => Math.hypot(px - p.x, pz - p.z) < 1.8)) continue;
        if (Math.abs(pz - plan.exit.z) <= 1 && Math.abs(px - plan.exit.x) <= plan.exit.width + 1) continue;
        const yaw = Math.atan2(dx, dz);
        const place = (
          color: number,
          along: number,
          out: number,
          wide: number,
          high: number,
          depth: number,
          lift = 0,
          tilt = 0,
        ) => {
          parts.put(
            shape,
            color,
            x + out * dx + along * dz,
            lift + high * 0.4,
            z + out * dz - along * dx,
            wide,
            high,
            depth,
            tilt,
            yaw,
          );
        };
        if (hall) {
          // Carved stone shoes for the wooden posts, keeping the joinery straight.
          if ((dx ? z : x) % 3 !== 0) continue;
          place(colors[0]!, 0, 0.48, 0.49, 0.18, 0.4);
          place(colors[1]!, 0, 0.48, 0.36, 0.115, 0.29, 0.13);
          continue;
        }
        // Correlated heights give a continuous ridge, with gaps rather than one boulder per cell.
        const swell =
          0.5 + 0.32 * Math.sin(x * 0.91 + z * 0.69 + phase) + 0.18 * Math.cos(x * 0.56 - z * 1.28);
        if (!rng.chance(0.48 + swell * 0.48)) continue;
        const along = (rng.next() - 0.5) * 0.42;
        const height = 0.18 + swell * 0.52 + rng.next() * 0.18;
        place(
          rng.pick(colors),
          along,
          0.45,
          0.48 + 0.47 * rng.next(),
          height,
          0.31 + swell * 0.22,
          0,
          (rng.next() - 0.5) * 0.45,
        );
        const sign = along > 0 ? -1 : 1;
        place(
          rng.pick(colors),
          along + sign * 0.34,
          0.51,
          0.31 + rng.next() * 0.23,
          height * 0.55,
          0.34,
          0,
          -sign * 0.19,
        );
        if (style === 'grove') {
          for (let i = -1; i <= 1; i++) {
            place(
              i === 0 ? 0x82ab46 : 0x4b852f,
              along + 0.07 * i,
              0.62,
              0.075,
              0.26 + rng.next() * 0.17,
              0.1,
              0.035,
              -i * 0.54,
            );
          }
        } else if (rng.chance(0.7)) {
          place(
            rng.pick(colors),
            along - sign * 0.16,
            0.655,
            0.18 + rng.next() * 0.11,
            0.075 + 0.09 * rng.next(),
            0.16,
          );
        }
      }
    }
  return parts.finish(new T.MeshLambertMaterial());
}
