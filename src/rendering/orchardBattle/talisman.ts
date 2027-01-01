import {
  KIZUNA_MUSUBI_DAMA_ID,
  KIWAMI_MUSUBI_DAMA_ID,
  knowledgeTalismanSubject,
} from '../../shared/musubiDama';
import { itemIconDesign } from '../itemIconDesign';
import { NQ as p } from '../palette';
import { ease } from './direction';
import { model, type Vec } from './geometry';
import { loop } from './westBosses/parts';
import { timing } from './effectTiming';

export function talisman(id: string) {
  const m = model();
  const { a, b } = itemIconDesign({ kind: 'consumable', id }).pal;
  const subject = knowledgeTalismanSubject(id);
  // Folded washi with a coloured rim, hanging cord and raised subject seal.
  const profile: Vec[] = [
    [-0.38, -0.53, 0],
    [0.38, -0.53, 0],
    [0.38, 0.37, 0],
    [0.18, 0.55, 0],
    [-0.18, 0.55, 0],
    [-0.38, 0.37, 0],
  ];
  const top = profile.map(([x, y]): Vec => [x, y, 0.094]);
  const inlay = profile.map(([x, y]): Vec => [x * 0.86, y * 0.87, 0.106]);
  profile.forEach((v, i) => {
    const j = (i + 1) % profile.length;
    m.face(b, v, profile[j]!, top[j]!, top[i]!);
    m.face(b, [0, 0, 0], profile[j]!, v);
    m.face(b, top[i]!, top[j]!, inlay[j]!, inlay[i]!);
    m.face(a, [0, 0, 0.106], inlay[i]!, inlay[j]!);
  });
  loop(m, b, 0, 0.55, 0.11, 0.1, 0.03, 'z', 0.18);
  const mark = (x: number, y: number, u: number, v: number, r = 0.024) =>
    m.rod(b, [x, y, 0.127], [u, v, 0.127], r, r, 7);
  if (!subject) {
    const knot = id === KIZUNA_MUSUBI_DAMA_ID;
    const y = knot ? 0.096 : 0.046;
    loop(m, b, 0, y, 0.13, 0.224, 0.029);
    if (knot) {
      for (const d of [-1, 1]) {
        loop(m, b, d * 0.097, -0.258, 0.133, 0.093, 0.02, 'z', 0.062);
        mark(0, -0.25, d * 0.073, -0.408, 0.021);
      }
    } else if (id === KIWAMI_MUSUBI_DAMA_ID) {
      for (const d of [-1, 1]) {
        mark(-0.1, -0.32, 0, -0.32 + d * 0.092);
        mark(0.1, -0.32, 0, -0.32 + d * 0.092);
        for (let i = 0; i < 3; i++)
          m.ell(p.violet, (0.15 + i * 0.058) * d, d * 0.265, 0.123, 0.062, i === 1 ? 0.066 : 0.033, 0.023);
      }
    } else {
      for (const x of [-0.147, 0, 0.147]) {
        m.ell(b, x, -0.307, 0.13, 0.047, 0.047, 0.028);
        m.rod(b, [x + 0.027, -0.286, 0.13], [x + 0.037, -0.39, 0.13], 0.027, 0.002);
      }
    }
    return m;
  }
  mark(-0.21, -0.34, 0.21, -0.34);
  switch (subject) {
    case 'kokugo':
      mark(-0.1, -0.09, 0.18, 0.22, 0.052);
      m.rod(p.ink, [-0.1, -0.09, 0.14], [-0.22, -0.22, 0.14], 0.075, 0.005);
      break;
    case 'sansu':
      for (const y of [-0.18, 0.18]) mark(-0.26, y, 0.26, y);
      for (const x of [-0.16, 0, 0.16]) {
        mark(x, -0.18, x, 0.18, 0.013);
        for (const y of [-0.068, 0.068]) m.ell(b, x, y, 0.134, 0.073, 0.044, 0.04);
      }
      break;
    case 'rika':
      for (const s of [-1, 1]) {
        mark(s * 0.06, 0.22, s * 0.06, 0.04);
        mark(s * 0.06, 0.04, s * 0.22, -0.18);
      }
      mark(-0.1, 0.22, 0.1, 0.22);
      mark(-0.22, -0.18, 0.22, -0.18);
      mark(-0.13, -0.105, 0.13, -0.105, 0.046);
      break;
    case 'shakai':
      for (let i = 0; i <= 3; i++) {
        const x = i * 0.16 - 0.24;
        const rise = i % 2 ? 0.041 : -0.041;
        mark(x, rise - 0.17, x, rise + 0.17);
        if (i < 3) for (const dy of [-0.17, 0.17]) mark(x, dy + rise, x + 0.16, dy - rise);
      }
      break;
    case 'eigo':
      for (const side of [-1, 1]) {
        for (const y of [-0.18, 0.13]) mark(0, y, side * 0.235, y + 0.045);
        mark(side * 0.235, -0.135, side * 0.235, 0.175);
      }
      mark(0, -0.18, 0, 0.13);
      mark(-0.19, -0.074, -0.115, 0.077, 0.017);
      mark(-0.055, -0.074, -0.115, 0.077, 0.017);
      mark(-0.153, -0.021, -0.089, -0.021, 0.016);
      for (const y of [0.058, -0.026]) mark(0.068, y, 0.178, y, 0.015);
      break;
    case 'seikatsu':
      for (const s of [-1, 1]) {
        mark(s * 0.22, 0, 0, 0.2);
        mark(s * 0.16, 0.034, s * 0.16, -0.2);
        m.ell(p.green, s * 0.042, -0.076, 0.144, 0.042, 0.092, 0.034, 0, 0, -s * 0.52);
      }
      mark(-0.16, -0.2, 0.16, -0.2);
      break;
  }
  return m;
}

const beat = timing.pause + timing.rock;
const verdict = (shakes: number) => timing.settle + shakes * beat + timing.resolve;
export function sealDuration(shakes: number, success: boolean) {
  return verdict(shakes) + timing.result + (success ? 0 : timing.escape + timing.shake);
}

export function sealPose(ms: number, shakes: number, success: boolean) {
  const elapsed = ms - timing.settle;
  const rocking = elapsed >= 0 && elapsed < shakes * beat;
  const t = rocking ? Math.max(0, (elapsed % beat) - timing.pause) / timing.rock : 0;
  const wobble = Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t);
  const reveal = ease((ms - verdict(shakes)) / timing.escape);
  return { wobble, size: success ? 0 : reveal, reveal };
}
