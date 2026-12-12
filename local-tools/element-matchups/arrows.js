import { multiplier } from './multipliers';

import { iconUrl } from '../../src/rendering/icons';
const elements = {
  flame: { name: '炎', subject: '国語', key: 'hino', color: '#ff9c78' },
  water: { name: '水', subject: '算数', key: 'mizu', color: '#8dd7ff' },
  wood: { name: '木', subject: '生活科', key: 'mori', color: '#a7dd9b' },
  earth: { name: '土', subject: '社会', key: 'tsuchi', color: '#dfbd94' },
  electric: { name: '電気', subject: '理科', key: 'denki', color: '#ffe279' },
  esper: { name: 'エスパー', subject: '英語', key: 'esper', color: '#e5a6ff' },
};
const coords = {
  flame: [205, 44],
  esper: [340, 113],
  wood: [340, 247],
  electric: [205, 316],
  water: [70, 247],
  earth: [70, 113],
};
const groups = [
  { id: 'minor', rate: 1.5, color: '#b7a7f0' },
  { id: 'major', rate: 2, color: '#91dbc2' },
];
const edges = groups.flatMap((group) =>
  Object.keys(elements).flatMap((from) =>
    Object.keys(elements)
      .filter((to) => multiplier(from, to) === group.rate)
      .map((to) => ({ ...group, from, to, reverse: multiplier(to, from) })),
  ),
);
const markers = groups
  .map(
    ({ id, color }) =>
      '<marker id="' +
      id +
      '-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 Z" fill="' +
      color +
      '"/></marker>',
  )
  .join('');
const paths = edges
  .map(({ id, from, to, color }) => {
    const [x, y] = coords[from],
      [nextX, nextY] = coords[to];
    const dx = nextX - x,
      dy = nextY - y,
      length = Math.hypot(dx, dy);
    const unitX = dx / length,
      unitY = dy / length;
    const line =
      'M ' +
      (x + unitX * 36) +
      ' ' +
      (y + unitY * 36) +
      ' L ' +
      (nextX - unitX * 39) +
      ' ' +
      (nextY - unitY * 39);
    return (
      '<path d="' +
      line +
      '" stroke="#1b2537" stroke-width="8" fill="none"/><path d="' +
      line +
      '" stroke="' +
      color +
      '" stroke-width="2.8" marker-end="url(#' +
      id +
      '-arrow)" fill="none"/>'
    );
  })
  .join('');
const nodes = Object.entries(coords)
  .map(([id, [x, y]]) => {
    const el = elements[id];
    const art = iconUrl('el-' + el.key);
    const icon =
      '<image href="' + art + '" x="-12" y="-26" width="24" height="24" style="image-rendering:pixelated"/>';
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ')"><circle r="33" fill="#111827" stroke="' +
      el.color +
      '" stroke-width="1.5"/>' +
      icon +
      '<text class="node-label" y="12">' +
      el.name +
      '</text><text class="node-subject" y="25">' +
      el.subject +
      '</text></g>'
    );
  })
  .join('');
const alt = edges
  .map(
    ({ from, to, rate, reverse }) =>
      elements[from].name + 'から' + elements[to].name + 'へ' + rate + '倍、逆は' + reverse + '倍',
  )
  .join('。');
document.getElementById('cross').innerHTML =
  '<svg class="diagram" viewBox="0 0 410 360" role="img" aria-label="' +
  alt +
  '"><defs>' +
  markers +
  '</defs>' +
  paths +
  nodes +
  '</svg>';
