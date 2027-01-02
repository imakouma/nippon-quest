import type { Skill } from '../../core/content/schemas';
import { NQ as p } from '../palette';
import { blend, clamp, ease } from './direction';
import { elementColors } from './elementColors';
import { type Model, model, type Vec } from './geometry';
import type { Mesh, Object3D } from './renderer';
import { choreography } from './skillChoreography';
import { addSkillCrest } from './skillCrests';
import { loop } from './westBosses/parts';

const { sin, cos, PI } = Math;

const subjectAccents = {
  kokugo: p.berry,
  sansu: p.aqua,
  rika: p.azure,
  shakai: p.orange,
  seikatsu: p.lime,
  eigo: p.blush,
};

export function skillDesign(skill?: Skill) {
  const [motif, flight, count, bend, crest] = choreography[skill?.id ?? ''] ?? ['star', 'arc', 1, 6];
  const [color, edge] = elementColors[skill?.element ?? 'hikari'];
  const accent = skill ? subjectAccents[skill.subject] : p.gold;
  return { motif, flight, count, bend: bend / 10, color, edge, crest, accent };
}

type Design = ReturnType<typeof skillDesign>;

// Local forward, lateral and height offsets. All missiles converge when the
// existing damage cue plays. A barrier uses local units around its caster.
export function skillPath({ flight, count, bend }: Design, t: number, lane: number): Vec {
  const phi = (lane * 2 * PI) / count;
  const side = lane - (count - 1) / 2;
  const arc = sin(PI * t) * bend;
  switch (flight) {
    case 'fan':
      return [t, arc * side, arc * (1 - 0.3 * Math.abs(side))];
    case 'orbit':
      return [1.06 * cos(phi + 2 * PI * t), 1.06 * sin(phi + 2 * PI * t), bend * 0.36 + arc * 0.56];
    case 'spiral':
      return [t, arc * cos(t * 3 * PI + phi), arc * (0.55 + 0.8 * sin(t * 3 * PI + phi))];
    case 'swell':
      return [t, arc * sin(t * 2 * PI + phi), arc * (0.66 + 0.62 * cos(t * 4 * PI + phi))];
    case 'meteor':
      return [ease(t * 1.22), arc * side, arc * (2.48 - t)];
    case 'stream':
      return [t, arc * side * 0.38, arc * 0.16];
    case 'volley':
      return [t, arc * (lane % 2 ? 1 : -1) * 0.56, arc * (1 + lane * 0.3)];
    case 'zigzag':
      return [t, arc * sin(7 * PI * t + phi) * 0.46, arc * (0.63 + 0.44 * Math.asin(sin(t * 9 * PI + phi)))];
    case 'arc':
      return [t, arc * side, arc * 1.27];
  }
}

export function skillSculpt({ motif, color: c, edge: e, crest, accent }: Design): Model {
  const m = model();
  const line = (a: Vec, b: Vec, r = 0.12, paint = c) => m.rod(paint, a, b, r, r, 7);
  switch (motif) {
    case 'blade':
      for (const side of [-1, 1]) {
        m.rod(e, [0, 0, 0.4], [side * 0.8, 0.24, 0], 0.22, 0.16, 5);
        m.rod(c, [side * 0.8, 0.24, 0], [side * 1.22, 0.5, -0.81], 0.168, 0.003, 5);
      }
      break;
    case 'hammer':
      line([-0.26, -0.94, 0], [0.21, 0.54, 0], 0.105, p.bark);
      line([-0.6, 0.8, 0], [0.93, 0.33, 0], 0.43);
      line([0.84, 0.36, 0], [0.96, 0.32, 0], 0.44, e);
      break;
    case 'drop':
      m.ell(c, 0, -0.16, 0, 0.64, 0.76, 0.64);
      m.rod(c, [0, -0.05, 0], [0.12, 1.13, 0], 0.66, 0.01);
      m.ell(e, -0.2, 0.06, 0.52, 0.16, 0.29, 0.15);
      break;
    case 'flame':
      for (let i = -1; i <= 1; i++) {
        const h = i === 0 ? 1.24 : 0.78;
        m.ell(c, i * 0.36, -0.16, 0, 0.36, 0.52, 0.4, 0, 0, 0, 10);
        m.rod(c, [i * 0.36, -0.04, 0], [i * 0.48 + 0.16, h, -0.37], 0.37, 0.002);
      }
      m.ell(e, 0, -0.21, 0.31, 0.32, 0.49, 0.33, 0, 0, 0, 10);
      break;
    case 'leaf':
    case 'feather':
      for (const s of [-1, 1]) {
        if (motif === 'leaf') m.ell(c, s * 0.22, 0, 0, 0.34, 0.96, 0.21, 0, 0, -s * 0.47, 10);
        else
          for (let i = 0; i < 4; i++)
            m.ell(
              i % 2 ? e : c,
              s * (0.49 + i * 0.065),
              0.52 - 0.29 * i,
              0,
              0.65 - 0.093 * i,
              0.166,
              0.13,
              0,
              0,
              s * 0.48,
              8,
            );
      }
      line([0, -0.88, 0], [0, 0.49, 0], 0.064, e);
      break;
    case 'spark':
      m.rod(c, [0.43, 1.2, 0], [-0.39, 0, 0], 0.006, 0.275, 5);
      line([-0.39, 0, 0], [0.37, 0.08, 0], 0.156, e);
      m.rod(c, [0.37, 0.08, 0], [-0.52, -1.17, 0], 0.27, 0.005, 5);
      break;
    case 'wall':
    case 'prism':
      m.rod(c, [0, -0.65, 0], [0, 0.65, 0], 0.88, motif === 'wall' ? 0.88 : 0.07, 4);
      line([0, -0.33, 0], [0, -0.12, 0], motif === 'wall' ? 0.91 : 0.73, e);
      break;
    case 'arrow':
      line([0, 0, -1.37], [0, 0, 0.58], 0.12, e);
      m.rod(c, [0, 0, 0.25], [0, 0, 1.44], 0.53, 0.004, 5);
      for (const s of [-1, 1]) m.rod(c, [0, 0, -0.59], [s * 0.51, 0, -1.31], 0.19, 0.04, 6);
      break;
    case 'shield':
      line([0, 0.15, -0.12], [0, 0.15, 0.12], 0.94, c);
      m.rod(e, [0, 0.15, 0.14], [0, 0.15, 0.41], 0.64, 0.21, 6);
      break;
    case 'brush':
      line([-0.12, -0.33, 0], [0.64, 1.06, 0], 0.132, p.sand);
      line([-0.12, -0.33, 0], [0.08, 0.01, 0], 0.18, e);
      m.rod(c, [-0.14, -0.34, 0], [-0.56, -1, 0], 0.264, 0.006);
      break;
    case 'book':
    case 'banner':
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++)
          line(
            [side * (0.12 + i * 0.2), -0.5 + 0.05 * i, 0],
            [side * (0.12 + i * 0.2), 0.53 + 0.05 * i, 0],
            0.146,
            i === 3 ? c : e,
          );
      }
      if (motif === 'banner') line([-0.84, -1, 0], [-0.84, 1, 0], 0.086, p.brown);
      break;
    case 'note':
      for (const x of [-0.58, 0.58]) {
        line([x, -0.4, 0], [x, 0.76, 0]);
        m.ell(e, x - 0.21, -0.46, 0, 0.42, 0.3, 0.34);
      }
      line([-0.58, 0.73, 0], [0.58, 0.73, 0], 0.166);
      break;
    case 'abacus':
      for (const y of [-0.6, 0.6]) line([-0.88, y, 0], [0.88, y, 0]);
      for (const x of [-0.55, 0, 0.55]) {
        line([x, -0.6, 0], [x, 0.6, 0], 0.057);
        for (const y of [-0.24, 0.24]) m.ell(e, x, y, 0, 0.254, 0.15, 0.25, 0, 0, 0, 8);
      }
      break;
    case 'ring':
      loop(m, c, 0, 0, 0, 0.73, 0.126);
      m.ell(e, 0.61, 0.41, 0, 0.28, 0.28, 0.28, 0, 0, 0, 8);
      break;
    case 'star':
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * PI) / 5;
        m.rod(c, [0, 0, 0], [sin(a), cos(a), 0], 0.41, 0.006, 5);
      }
      m.ell(e, 0, 0, 0, 0.384, 0.384, 0.441);
      break;
  }
  if (crest) addSkillCrest(m, crest, accent);
  return m;
}

// Each move owns a distinct head within this GPU context. A trail
// reuses one low-poly glint per point instead of repeating the detailed head.
export function skillEffect(upload: (m: Model) => Mesh) {
  const meshes = new Map<string, Mesh>();
  function get(key: string, build: () => Model) {
    let mesh = meshes.get(key);
    if (!mesh) {
      mesh = upload(build());
      meshes.set(key, mesh);
    }
    return mesh;
  }
  return (skill?: Skill) => {
    const fx = skillDesign(skill);
    const head = get(skill?.id ?? 'default', () => skillSculpt(fx));
    const spark = get(fx.color, () => {
      const m = model();
      m.ell(fx.color, 0, 0, 0, 1, 1, 1, 0, 0, 0, 7);
      return m;
    });
    return (
      objects: Object3D[],
      start: Vec,
      end: Vec,
      travel: number,
      facing: number,
      heroY: number,
      targetY: number,
    ) => {
      const ward = fx.flight === 'orbit';
      const n = fx.count;
      for (let lane = 0; lane < n; lane++) {
        const delay = fx.flight === 'volley' ? lane * 0.092 : 0;
        const tail = ward ? 1 : Math.ceil(26 / n);
        for (let j = 0; j < tail; j++) {
          const t = travel - (j * 0.42) / tail - delay;
          if (t <= 0 || t >= 1) continue;
          const [p, x, y] = skillPath(fx, t, lane);
          const pos = ward ? blend(start, start, 0) : blend(start, end, 0.09 + p * 0.84);
          pos[0] += x * cos(facing) + (ward ? p * sin(facing) : 0);
          pos[2] -= x * sin(facing) - (ward ? p * cos(facing) : 0);
          pos[1] += y + heroY + (ward ? -0.22 : t * (targetY - heroY));
          const radius = j === 0 ? (ward ? 0.48 : 0.42 - 0.022 * n) : 0.158 * (1 - j / tail);
          const size = radius * clamp(t * 8) * clamp((1 - t) * 8);
          const yaw = ward
            ? facing + PI / 2 - (lane * 2 * PI) / n - 2 * PI * t
            : fx.motif === 'arrow'
              ? facing
              : sin(t * 7 + lane) * 0.58;
          objects.push({
            mesh: j ? spark : head,
            origin: pos,
            scale: [size, size, size],
            material: j ? 4 : 2,
            yaw,
            glint: j ? 0 : 0.18,
          });
        }
      }
    };
  };
}
