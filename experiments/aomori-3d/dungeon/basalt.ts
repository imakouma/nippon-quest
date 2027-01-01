import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { Scenery } from '../scenery';
import type { DungeonPlan } from './plan';

// Broad faces match the square grid, but the corners and strata break along the rock.
export function basalt(shape: number) {
  const rng = createRng('osorezan:column' + shape);
  const profile = [
    [0, 0.97, 0.42],
    [0.12, 1, 0.77],
    [0.72, 1, 0.9],
    [0.91, 0.94, 1.05],
    [1, 0.78, 1.23],
  ];
  const positions: number[] = [],
    colors: number[] = [];
  const corners = [
    [-0.33, -0.5],
    [0.31, -0.5],
    [0.5, -0.27],
    [0.5, 0.3],
    [0.3, 0.5],
    [-0.32, 0.5],
    [-0.5, 0.28],
    [-0.5, -0.3],
  ];
  // Keep the base closed. Each upper facet follows the same fracture through the strata.
  const cuts = corners.map(() => ({
    drop: rng.next() * 0.12,
    radius: 0.8 + rng.next() * 0.31,
    angle: (rng.next() - 0.5) * 0.32,
  }));
  const vertex = (row: number, i: number, shade: number) => {
    const [y, r, light] = profile[row]!;
    const [x, z] = corners[i]!;
    const { drop, radius, angle } = cuts[i]!;
    const t = Math.max(0, (row - 2) / 2);
    const a = t * angle;
    const scale = r! * (1 + (radius - 1) * t);
    positions.push(
      (x! * Math.cos(a) - z! * Math.sin(a)) * scale,
      y! - (row > 1 ? drop : 0),
      (z! * Math.cos(a) + x! * Math.sin(a)) * scale,
    );
    const v = shade * light!;
    colors.push(v, v, v);
  };
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    for (let row = 0; row < 4; row++) {
      const shade = 0.78 + rng.next() * 0.28;
      vertex(row, i, shade);
      vertex(row + 1, i, shade);
      vertex(row + 1, j, shade);
      vertex(row, i, shade);
      vertex(row + 1, j, shade);
      vertex(row, j, shade);
    }
    positions.push(0, 1, 0);
    colors.push(1.04, 1.04, 1.04);
    vertex(4, j, 0.77);
    vertex(4, i, 0.77);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// The local rock beds determine the exposed wall, the distant shelf and the paving.
export function volcanicPalette(id: DungeonPlan['id']) {
  switch (id) {
    case 'nagasaki':
      return {
        seed: 'unzen',
        core: 0x50494d,
        sulfur: true,
        colors: [0xb6a899, 0xc7b9a7, 0xb29a7f, 0xaeaba2, 0x958e89, 0xcfbda2],
        flags: ['#b5a58e', '#aa9a87', '#aa9889', '#ad9e93', '#b5a596', '#a89683'],
      };
    case 'kumamoto':
      return {
        seed: 'aso',
        core: 0x35212b,
        sulfur: false,
        colors: [0x933f35, 0xa9513b, 0x934533, 0x702e28, 0x813c35, 0xb55939],
        flags: ['#894839', '#93493d', '#975546', '#955548', '#ad614a', '#96473c'],
      };
    case 'kagoshima':
      return {
        seed: 'kaimon',
        core: 0x252c43,
        sulfur: false,
        colors: [0x37415b, 0x465062, 0x494d60, 0x444355, 0x364451, 0x4a5363],
        flags: ['#575869', '#625e67', '#63616f', '#616175', '#555969', '#666374'],
      };
    case 'kanagawa':
      return {
        seed: 'owakudani',
        core: 0x38363a,
        sulfur: true,
        colors: [0x686b69, 0x929080, 0x836f5b, 0x777268, 0x575559, 0x998e74],
        flags: ['#908271', '#817777', '#867969', '#998978', '#948671', '#827666'],
      };
    case 'hokkaido':
      return {
        seed: 'usu',
        core: 0x2c2a42,
        sulfur: false,
        colors: [0x5d5056, 0x764d45, 0x71413c, 0x60444b, 0x544454, 0x59434a],
        flags: ['#886350', '#7d564c', '#845d4b', '#856455', '#765754', '#946a51'],
      };
    case 'aomori':
      return {
        seed: 'osorezan',
        core: 0x2c2a42,
        sulfur: false,
        colors: [0x454364, 0x494964, 0x504866, 0x454963, 0x514960, 0x3c405b],
        flags: ['#645968', '#695d6a', '#716270', '#675a66', '#665a69', '#716472', '#6d6069'],
      };
    default:
      throw new Error('Missing volcanic palette for ' + id);
  }
}

export function lavaWalls(plan: DungeonPlan) {
  const rock = new Scenery(),
    fire = new Scenery();
  const { wall, width, height, decor, background } = plan;
  const { core, colors, seed, sulfur } = volcanicPalette(plan.id);
  const rng = createRng(seed + ':caldera');
  const caps = createRng(seed + ':caps');
  const forms = [basalt(0), basalt(1), basalt(2)];
  const chip = new T.DodecahedronGeometry(0.5);
  chip.setAttribute(
    'color',
    new T.BufferAttribute(new Float32Array(chip.getAttribute('position').count * 3).fill(1), 3),
  );
  const seamLights: { x: number; y: number; z: number }[] = [];
  const stripe = new T.BoxGeometry();
  const vents = [];
  // Continue the rock shelf beyond the map edge so that rotating at the exit never exposes a seam.
  for (let z = -3; z < height + 3; z++)
    for (let x = -3; x < width + 3; x++) {
      const index = z * width + x;
      if (!wall(x, z)) {
        const block = decor[index];
        if (block === 56 || block === 258) {
          const vent = block === 258;
          if (vent) vents.push({ x, z });
          rock.put(chip, 0x3c3246, x, 0.25, z, 0.96, vent ? 0.62 : 0.92, 0.94, 0.3, rng.next(), 0.16);
          rock.put(chip, 0x867784, x - 0.18, 0.22, z + 0.24, 0.55, 0.54, 0.44, 0.1, 0.6);
          rock.put(chip, 0x59465b, x + 0.27, 0.14, z + 0.24, 0.37, 0.39, 0.42, 0.3, 0.5);
          if (vent) {
            rock.put(forms[1]!, sulfur ? 0xc09945 : 0x8b655f, x, 0.36, z, 0.63, 0.23, 0.61);
            if (sulfur) {
              for (let i = 0; i < 9; i++) {
                const a = i * ((2 * Math.PI) / 9);
                rock.put(
                  chip,
                  i % 3 ? 0xffda60 : 0xffedba,
                  x + 0.235 * Math.cos(a),
                  0.57,
                  z + 0.225 * Math.sin(a),
                  0.22,
                  0.12 + rng.next() * 0.16,
                  0.18,
                  0,
                  -a,
                );
              }
            }
            fire.put(stripe, 0xff6f29, x, 0.58, z, 0.34, 0.018, 0.27, 0, 0.32);
          }
        }
        continue;
      }
      const rim = !wall(x, z + 1) || !wall(x, z - 1) || !wall(x - 1, z) || !wall(x + 1, z);
      const face = rim && background[index] === 232;
      const top = (rim ? 1.03 : 1.34) + rng.next() * (rim ? 0.4 : 0.77);
      const form = rng.pick(forms);
      rock.put(form, core, x, -0.09, z, 1.045, top + 0.016, 1.045);
      if (rim) {
        rock.put(form, sulfur ? 0x735441 : 0x594255, x, 0.07, z, 1.07, 0.44, 1.065);
        rock.put(form, rng.pick(colors), x, 0.46, z, 1.067, top - 0.47, 1.065);
      }
      rock.put(
        form,
        rim
          ? rng.pick(colors)
          : sulfur
            ? rng.pick([0x484449, 0x524e4e, 0x655e56])
            : rng.pick([0x29283f, 0x31304f, 0x36344c]),
        x,
        top - 0.14,
        z,
        0.94 + caps.next() * 0.22,
        0.24 + caps.next() * 0.11,
        0.96 + caps.next() * 0.18,
        (caps.next() - 0.5) * 0.19,
        (caps.next() - 0.5) * 0.92,
        (caps.next() - 0.5) * 0.15,
      );
      if (rng.chance(rim ? 0.5 : 0.42)) {
        const w = 0.16 + (rim ? 0.51 : 1.04) * rng.next();
        rock.put(
          chip,
          rng.pick(colors),
          x + rng.next() * 0.34 - 0.17,
          top + 0.095,
          z + 0.13,
          w,
          w * 0.73,
          w * 0.78,
          0.2,
          rng.next(),
        );
      }
      if (!rim) continue;
      // The red scoria of Aso is banded with older, dark ash. The coast of Kaimon has green ledges.
      if (plan.id === 'kumamoto') {
        const h = 0.55 + 0.09 * Math.cos(x * 0.9 + z);
        rock.put(form, 0x4a282a, x, h, z, 1.096, 0.132, 1.096);
        rock.put(form, 0xda7146, x, h + 0.109, z, 1.088, 0.075, 1.088);
      } else if (plan.id === 'kagoshima' && rng.chance(0.55)) {
        rock.put(form, 0x405943, x, top - 0.041, z, 1.055, 0.21, 1.056);
        for (const side of [-1, 0, 1]) {
          rock.put(
            chip,
            rng.pick([0x789448, 0x608446, 0x49855a]),
            x + 0.29 * side,
            top + 0.129,
            z + 0.22 * Math.cos(x + side),
            0.53,
            0.21 + rng.next() * 0.16,
            0.54,
          );
        }
      }
      // Mineral deposits follow the exposed lip of the rock, clear of the walking tiles.
      if (sulfur && rng.chance(face ? 0.8 : 0.39)) {
        rock.put(form, 0xd3b575, x, top - 0.21, z, 1.09, 0.11, 1.09);
        for (let k = -2; k <= 2; k++) {
          const w = rng.next() * 0.18 + 0.15;
          rock.put(
            chip,
            rng.pick(
              plan.id === 'nagasaki' ? [0xffefd2, 0xfff6de, 0xeada87] : [0xe0bf4e, 0xffda4b, 0xffefae],
            ),
            x + 0.173 * k,
            top + 0.1,
            z + 0.21 + rng.next() * 0.12,
            w,
            w * 0.66,
            w * 0.85,
            0.32,
            k,
          );
        }
      }
      for (const [dx, dz] of [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ] as const) {
        if (wall(x + dx, z + dz)) continue;
        const sideways = rng.next() - 0.5;
        const px = x + dx * 0.54 + dz * sideways,
          pz = z + dz * 0.54 - dx * sideways;
        for (let n = 0; n < 4; n++) {
          const w = 0.08 + rng.next() ** 2 * 0.37;
          rock.put(
            chip,
            rng.pick([0x78667b, 0x514963, 0x3b3954]),
            px + dx * rng.next() * 0.15 + dz * 0.12 * n,
            w * 0.2,
            pz + dz * rng.next() * 0.15 - dx * 0.12 * n,
            w,
            w * 0.76,
            w * 0.82,
            rng.next(),
            rng.next(),
          );
        }
        if (rng.chance(face ? 0.32 : 0.12)) {
          const offset = rng.next() * 0.32 - 0.16;
          const tilt = rng.chance(0.5) ? 1 : -1;
          seamLights.push({ x: x + dx * 0.61 + dz * offset, y: 0.48, z: z + dz * 0.61 - dx * offset });
          for (const [u, y, length, roll] of [
            [0, 0.27, 0.26, -0.17],
            [0.094, 0.46, 0.24, -0.76],
            [0.157, 0.655, 0.28, 0.16],
          ] as const) {
            const a = x + dx * 0.536 + dz * (offset + tilt * u),
              b = z + dz * 0.536 - dx * (offset + tilt * u);

            // Rotate in the local wall plane even on the two east-west faces.
            fire.put(
              chip,
              y < 0.4 ? 0xffcd61 : 0xff6421,
              a,
              y,
              b,
              0.076,
              length * 1.42,
              0.082,
              roll * dz * tilt,
              0,
              roll * dx * tilt,
            );
          }
        }
      }
    }
  const paint = new T.MeshLambertMaterial({ vertexColors: true });
  const walls = rock.finish(paint);
  const glow = new T.MeshBasicMaterial({ color: 0xffffff });
  const cracks = fire.finish(glow);
  for (const child of cracks.children) child.castShadow = false;
  return { walls, paint, cracks, glow, vents, seamLights };
}
