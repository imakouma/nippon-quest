import { NQ as p } from '../palette';
import { type Model, type Vec, fitBattleModel } from './geometry';
import { shape } from './heroShape';
import { gem, loop } from './westBosses/parts';
import type { regalia } from './bossRegalia';
import { elementColors } from './elementColors';

// Build the transformation on a fresh copy of the grounded boss. Keep faces, hands,
// horns and the original rig visible in front of the radial ornaments.
export function dressBoss(m: Model, [crest, element]: (typeof regalia)[string], final: boolean) {
  const [cloth, edge] = elementColors[element];
  const gold = final ? p.cream : p.gold;
  const { PI, cos, sin } = Math;
  let span = 0;
  for (let i = 0; i < m.vertices.length; i += 9) span = Math.max(span, Math.abs(m.vertices[i]!));
  const arm = Math.max(0.82, Math.min(1.36, span + 0.2));
  const z = -0.43;
  m.part(20);
  if (final || crest === 'mirror') {
    loop(m, gold, 0, 1.09, z - 0.05, 1.1, 0.038);
    for (let i = 0; i < 12; i++) {
      const theta = (i * PI) / 6;
      gem(m, 1.1 * cos(theta), 1.09 + 1.1 * sin(theta), z, 0.082, cloth);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * arm;
    const a: Vec = [0.2 * s, 0.84, z];
    switch (crest) {
      case 'lantern':
      case 'standard': {
        m.rod(p.bark, a, [x, 2.14, z], 0.04, 0.024);
        m.rod(gold, [x - s * 0.16, 2.09, z], [x + s * 0.3, 2.09, z], 0.033);
        const pole = x + s * 0.11;
        if (crest === 'lantern') {
          m.rod(gold, [pole, 2.09, z], [pole, 1.77, z], 0.02);
          m.ell(cloth, pole, 1.72, z, 0.21, 0.29, 0.21);
          for (const dy of [-0.21, -0.07, 0.07, 0.21])
            loop(
              m,
              dy === 0.07 ? gold : p.bark,
              pole,
              1.72 + dy,
              z,
              0.216 * Math.sqrt(1 - (dy / 0.29) ** 2),
              0.017,
              'y',
            );
          m.rod(gold, [pole, 1.48, z], [pole, 1.22, z], 0.02, 0.067);
        } else {
          for (let i = 0; i < 6; i++) {
            const px = pole + (i - 2.5) * 0.067;
            m.rod(
              i === 0 || i === 5 ? gold : cloth,
              [px, 2.07, z],
              [px, 1.11 + 0.04 * i, z + 0.12 * sin(i)],
              0.042,
              0.045,
              6,
            );
          }
          gem(m, pole, 1.79, z + 0.06, 0.132, edge);
        }
        break;
      }
      case 'wave':
      case 'plume': {
        for (let i = 0; i < 4; i++) {
          const y = 0.48 + i * 0.31;
          const w = x * (1.29 - 0.063 * i);
          const tip = crest === 'wave' ? w - 0.24 * s : w + 0.085 * s;
          shape(
            m,
            i % 2 ? edge : cloth,
            [
              [0.16 * s, 0.92, z, 0.025],
              [0.64 * x, y, z, 0.14],
              [w, y + 0.13, z + 0.041, 0.13],
              [w + 0.09 * s, y + 0.37, z + 0.13, 0.074],
              [tip, y + 0.47, z + 0.19, 0.002],
            ],
            true,
            9,
          );
          if (crest === 'wave') m.ell(p.ice, tip, y + 0.45, z + 0.18, 0.076, 0.089, 0.072);
        }
        break;
      }
      case 'blade':
      case 'crystal':
      case 'fan': {
        const blades = crest === 'fan' ? 6 : 3;
        for (let i = 0; i < blades; i++) {
          const t = i / (blades - 1);
          const tip: Vec = [x * (1.51 - t * 0.81), 0.86 + 1.35 * Math.sin(t * 1.57), z + 0.06 * t];
          const mid: Vec = [0.76 * tip[0], 0.18 + tip[1] * 0.78, z];
          if (crest === 'fan' && i < blades - 1) {
            const next = (i + 1) / (blades - 1);
            const ridge: Vec = [
              (tip[0] + x * (1.51 - next * 0.81)) / 2,
              (tip[1] + 0.86 + 1.35 * sin(next * 1.57)) / 2,
              z - 0.14,
            ];
            m.face(cloth, a, tip, ridge);
            m.face(edge, a, ridge, [
              x * (1.51 - next * 0.81),
              0.86 + 1.35 * sin(next * 1.57),
              z + 0.06 * next,
            ]);
          }
          const r = crest === 'fan' ? 0.025 : crest === 'blade' ? 0.087 : 0.154;
          m.rod(crest === 'fan' ? gold : cloth, a, mid, 0.035, r, 5);
          m.rod(crest === 'blade' ? p.ice : edge, mid, tip, r, 0.008, 5);
        }
        break;
      }
      case 'gate':
        m.rod(cloth, [x, 0.12, z], [x, 2.12, z], 0.109, 0.078);
        for (const dy of [0.25, 1.89, 2.12]) {
          m.rod(gold, [x, dy, z], [x, dy + 0.065, z], 0.122);
          if (dy > 1) m.rod(dy > 2 ? p.night : cloth, [0, dy, z], [x * 1.26, dy + 0.08, z], 0.072);
        }
        break;
      case 'mirror':
        loop(m, cloth, x, 1.38, z + 0.08, 0.36, 0.053);
        m.ell(p.ice, x, 1.38, z + 0.08, 0.34, 0.34, 0.068);
        gem(m, x, 1.38, z + 0.14, 0.17, edge);
        break;
    }
    gem(m, s * arm * 0.69, 1.03, z + 0.2, 0.105, edge);
  }
  m.part(0);
  return fitBattleModel(m);
}
