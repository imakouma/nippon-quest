/**
 * 戦闘・図鑑・地図と学習ロードマップで共有する記号。
 * 16pxでも読めるよう、輪郭を太くし、属性には色と形を併用する。
 */
function emblem(color: string, shape: string, detail = '') {
  return { color, shape, detail };
}

const fire = emblem(
  '#ff7958',
  'M13 2c1 6-5 7-3 11 2-1 4-3 5-6 7 5 7 15-3 15C4 22 2 15 6 10c0 2 1 2 1 2 0-5 4-6 6-10Z',
  'M12 14q-4 4 0 5 4-1 0-5Z',
);
const water = emblem('#54caff', 'M12 2C9 6 4 11 4 14a8 8 0 1 0 16 0c0-3-5-8-8-12Z', 'M8 14q0 3 3 4');
const leaf = emblem('#6ad890', 'M4 19C-1 5 13 6 21 3c0 15-6 20-17 16Z', 'M5 18 16 9m-5 5v-4m0 4h4');
const star = emblem(
  '#ffd254',
  'M12 2l3.1 6.4 7 .9-5.1 5 1.3 7L12 18l-6.3 3.3L7 14.3l-5.1-5 7-.9Z',
  'm9 11 2-.5 1-2',
);
const bag = emblem(
  '#e9a767',
  'M8 9V7a4 4 0 0 1 8 0v2M4 9h16l1 10q0 2-3 2H6q-3 0-3-2Z',
  'M5 10q7 7 14 0m-7 3v2',
);
const scroll = emblem('#ffe8ad', 'M6 3h13q3 1 2 5h-4v10q0 3-3 3H5Q2 21 2 16h4V3Z', 'M9 8h5m-5 4h4');
const mountain = emblem('#84cfa0', 'm1 20 8-15 5 7 3-5 6 13Z', 'm6 11 3 1 2-2m3 3 2 2');
const shrine = emblem('#ff8765', 'M2 4q10 2 20 0l-1 4H3ZM5 8h3v14H5Zm11 0h3v14h-3ZM3 11h18v3H3Z');
const jewel = emblem('#b89fff', 'm2 10 5-6h10l5 6-10 12Z', 'M4 10h16M9 6l-1 4 4 9 4-9-1-4');

export const ICONS: Readonly<Record<string, ReturnType<typeof emblem>>> = {
  'el-hino': fire,
  'el-mizu': water,
  'el-mori': leaf,
  'el-tsuchi': emblem('#ecad77', 'm2 18 3-10 7-5 7 4 3 11-9 3Z', 'm6 9 7 2 5-3m-5 3v7'),
  'el-denki': emblem('#ffdc53', 'M15 1 3 14h7l-1 9L21 9h-8Z'),
  'el-esper': emblem('#d29bff', 'M2 12q10-16 20 0Q12 28 2 12Z', 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'),
  'el-kaze': emblem('#85f0d8', 'M2 8h11a3 3 0 1 0-3-3M4 12h15a3 3 0 1 0-3-3M2 16h10a3 3 0 1 1-3 3'),
  'el-hikari': emblem('#ffe48b', 'M12 1q2 9 11 11-9 2-11 11Q10 14 1 12 10 10 12 1Z', 'M12 10v4'),
  'el-yami': emblem('#ac92fa', 'M20 16A10 10 0 0 1 9 3a10 10 0 1 0 11 13Z', 'M16 4v5m-2.5-2.5h5'),
  'el-none': emblem('#bfcce4', 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0Z', 'M8 12h8'),
  'subj-sansu': water,
  'subj-kokugo': fire,
  'subj-seikatsu': leaf,
  'subj-rika': emblem('#4dd7b1', 'M8 3h8m-7 0v7L3 19q-1 2 2 2h14q3 0 2-2l-6-9V3Z', 'M8 14h8m-5 3h.2'),
  'subj-shakai': emblem(
    '#7fbef8',
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
    'M3 12h18m-9-9q-8 9 0 18 8-9 0-18',
  ),
  'subj-eigo': emblem('#fc98bd', 'M12 7Q8 3 2 5v14q6-2 10 2 4-4 10-2V5Q16 3 12 7Z', 'M12 8v11'),
  hero: emblem('#ffce64', 'm4 12-2-8 6 4 4-6 4 6 6-4-2 8v7H4Z', 'M5 15h14M12 9v2'),
  boss: emblem(
    '#fd7567',
    'M7 5Q4 6 2 2 1 8 4 10q-3 8 8 12 11-4 8-12 3-2 2-8-2 4-5 3Q12 2 7 5Z',
    'm7 11 2 1m6 0 2-1m-7 6 2-1 2 1',
  ),
  star,
  'star-off': { ...star, color: '#bfcde1' },
  town: emblem('#ffa362', 'M5 11v10h14V11M2 11 12 2l10 9Z', 'M10 20v-5h4v5'),
  field: mountain,
  dungeon: emblem('#c497ef', 'M2 21V9h3V4h4v5h6V4h4v5h3v12Z', 'M9 20v-4a3 3 0 1 1 6 0v4'),
  ship: emblem('#7edfff', 'M12 2v11H3Zm3 3 6 8h-6ZM2 16h20l-5 5H7Z'),
  gate: shrine,
  bridge: emblem('#ffb777', 'M3 3h3v18H3ZM18 3h3v18h-3ZM1 14h22v3H1ZM6 5q6 12 12 0'),
  tunnel: emblem('#e4b585', 'M2 21V11a10 10 0 1 1 20 0v10h-5V11a5 5 0 1 0-10 0v10Z'),
  rail: emblem(
    '#81dfe4',
    'M8 2h8q4 0 4 4v9q0 3-4 3H8q-4 0-4-3V6q0-4 4-4Zm0 16-4 4m12-4 4 4',
    'M8 6h8v4H8Zm0 8h.1m7.9 0h.1',
  ),
  chest: emblem('#ffbd49', 'M2 11V8a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v12H2ZM2 11h20', 'M12 10v4'),
  'motif-landmark': shrine,
  'motif-nature': mountain,
  'motif-history': scroll,
  'motif-craft': jewel,
  'motif-festival': star,
  'motif-food': emblem('#f99b72', 'M2 11q1 10 10 10t10-10Zm5-3q4-1 1-6m5 6q4-1 1-6'),
  'cmd-item': bag,
};

export function iconSvg(name: string): string | null {
  const icon = Object.hasOwn(ICONS, name) ? ICONS[name] : undefined;
  if (!icon) return null;
  const { color, shape, detail } = icon;
  // An outlined stroke keeps small marks legible on both parchment and dark panels.
  const line = name === 'el-kaze';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="${shape}" fill="${line ? 'none' : color}" stroke="#1a2441" stroke-width="${line ? 4.5 : 2.7}"/><path d="${shape}" fill="none" stroke="${color}" stroke-width="${line ? 2.5 : 1}"/><path d="${detail}" fill="none" stroke="#fffaf0" stroke-width="2.2"/></svg>`;
}

const urls = new Map<string, string>();
export function iconUrl(name: string): string | null {
  const hit = urls.get(name);
  if (hit) return hit;
  const svg = iconSvg(name);
  if (!svg) return null;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  urls.set(name, url);
  return url;
}
