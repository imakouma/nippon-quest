/** 名所の絵はがき。128単位の構図を発見画面でも高密度の端末でも同じように描く。 */
export type Painting = (variant: string, seed: number) => string;
const colors = {
  sky: ['67b7ef', 'fff2cf'],
  dusk: ['725ba3', 'ffb07e'],
  night: ['14214d', '705099'],
  water: ['52dfd8', '1761a5'],
  lawn: ['c5ed78', '48a76a'],
  pine: ['53bb88', '18465d'],
  stone: ['b7bec3', '535c70'],
  roof: ['5582a2', '162947'],
  snow: ['ffffff', 'bbdef3'],
  wood: ['c38355', '593953'],
  gold: ['fff197', 'ee9825'],
  sand: ['fff0b4', 'ec9553'],
  silk: ['ffad85', 'd32e44'],
  blossom: ['fff2f3', 'fc80af'],
  ice: ['bffffb', '4c9fdd'],
} as const;
const gradients = Object.entries(colors)
  .map(
    ([id, [light, dark]]) =>
      `<linearGradient id="${id}" x2="0.25" y2="1"><stop stop-color="#${light}"/><stop offset="1" stop-color="#${dark}"/></linearGradient>`,
  )
  .join('');
const fill = (color: string) => (color.startsWith('#') ? color : `url(#${color})`);
export const path = (d: string, color: string) => `<path d="${d}" fill="${fill(color)}"/>`;
export const line = (d: string, color: string, width = 2) =>
  `<path d="${d}" stroke="${fill(color)}" stroke-width="${width}" fill="none"/>`;
export const oval = (x: number, y: number, w: number, h: number, color: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill(color)}"/>`;
export const rect = (x: number, y: number, w: number, h: number, color: string, r = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill(color)}"/>`;
export const repeat = (n: number, render: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => render(i)).join('');
export const place = (x: number, y: number, s: number, art: string, deg = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s})">${art}</g>`;
export function sky(seed: number, mode: 'night' | 'dusk' | 'sky' = 'sky') {
  const x = seed % 2 ? 20 + (seed % 13) : 106 - (seed % 13);
  const y = 18 + (seed % 11);
  return (
    rect(0, 0, 128, 128, mode) +
    oval(x, y, 21, 21, '#fff8cb38') +
    oval(x, y, 13, 13, '#fff7c8') +
    (mode === 'night'
      ? repeat(17, (i) => oval((i * 47 + seed) % 126, 5 + ((i * 23 + seed) % 54), 1, 1, '#fff'))
      : repeat(3, (i) =>
          place(
            (i * 51 + seed) % 137,
            16 + ((i * 11 + seed) % 29),
            0.72 + 0.1 * i,
            path('M-20 4Q-21 0-11 -1C-9 -14 7 -10 9 -4Q20 -5 21 4Z', '#ffffffb0'),
          ),
        ))
  );
}
export const hills =
  path('M0 50Q19 36 40 55T90 46Q110 30 128 49V128H0Z', '#6d9fa8') +
  path('M0 71Q34 41 79 64Q103 70 128 52V128H0Z', 'pine');
export const meadow =
  path('M0 83Q67 67 128 88V128H0Z', 'lawn') + path('M0 104Q49 120 128 90V128H0Z', '#337c706b');
export const shadow = oval(64, 107, 42, 8, '#1a245451');
export function sea(y = 79, color = 'water') {
  return (
    rect(0, y, 128, 128 - y, color, 0) +
    line(`M0 ${y}H128`, '#f8fff5', 1.7) +
    repeat(18, (i) =>
      line(`M${(i * 49) % 121} ${y + 4 + ((i * 13) % (126 - y))}h${3 + (i % 10)}`, '#ecfff6a6', 1 + (i % 2)),
    )
  );
}
export function tree(color = 'pine') {
  return (
    line('M0 0V-21M0 -6L-5 -13', '#674b47', 3) +
    oval(0, -21, 12, 13, color) +
    oval(-6, -15, 10, 8, color) +
    oval(7, -14, 10, 8, color) +
    oval(-4, -26, 5, 3, '#fff5b450')
  );
}
export const grove = (seed: number, color = 'pine') =>
  repeat(8, (i) => place(18 * i + (seed % 6), 87 + (i % 3), 0.44 + ((seed * i) % 33) / 100, tree(color)));
export const peaks =
  path('M-5 84Q19 80 58 18L71 18Q96 64 133 84Z', 'roof') +
  path('M-5 84Q19 80 58 18L65 18L40 71L62 53L54 84Z', '#5284af') +
  path('M39 47Q48 34 58 18L71 18L89 47L72 35L70 45L61 32L47 50L51 37Z', 'snow');
export const sail = path('M-17 0H19L12 6H-11Z', 'wood') + path('M-11 -2L0 -26V-2Z M3 -19L15 -3H3Z', 'snow');
export function postcard(painting: Painting, variant: string | undefined, seed: number) {
  const art = painting(variant ?? '', seed);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 128 128" stroke-linecap="round" stroke-linejoin="round"><defs>${gradients}<clipPath id="crop"><rect x="1" y="1" width="126" height="126" rx="17"/></clipPath></defs><g clip-path="url(#crop)">${art}</g><rect x="1" y="1" width="126" height="126" rx="17" fill="none" stroke="#ffe7ab" stroke-width="2"/></svg>`;
}
