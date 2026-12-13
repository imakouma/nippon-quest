import { multiplier } from './multipliers';

const elements = [
  { id: 'flame', name: '炎', subject: '国語' },
  { id: 'water', name: '水', subject: '算数' },
  { id: 'wood', name: '木', subject: '生活科' },
  { id: 'earth', name: '土', subject: '社会' },
  { id: 'electric', name: '電気', subject: '理科' },
  { id: 'esper', name: 'エスパー', subject: '英語' },
];
const cycles = [
  ['water', 'flame', 'wood'],
  ['earth', 'electric', 'esper'],
];
const byId = (id) => document.getElementById(id);
const byElement = (id) => elements.find((element) => element.id === id);
const badge = ({ id, name, subject }) =>
  '<span class="element ' + id + '">' + name + '<small>' + subject + '</small></span>';
const crossCycle = ['flame', 'esper', 'wood', 'electric', 'water', 'earth'];
byId('cross').textContent = [...crossCycle, crossCycle[0]].map((id) => byElement(id).name).join(' → ');
byId('lanes').innerHTML = cycles
  .map(
    (cycle) =>
      '<div class="lane">' +
      [...cycle, cycle[0]].map((id) => badge(byElement(id))).join('<i aria-label="に有利">→</i>') +
      '</div>',
  )
  .join('');
for (const control of ['attack', 'defense'])
  for (const el of elements) byId(control).add(new Option(el.name + '（' + el.subject + '）', el.id));
byId('attack').value = 'flame';
byId('defense').value = 'esper';
byId('head').innerHTML =
  '<tr><th scope="col">攻撃 ＼ 防御</th>' +
  elements.map((el) => '<th scope="col">' + badge(el) + '</th>').join('') +
  '</tr>';
function render() {
  const attack = byId('attack').value,
    defense = byId('defense').value;
  const rate = multiplier(attack, defense);
  byId('result').textContent =
    byElement(attack).name +
    ' → ' +
    byElement(defense).name +
    '　' +
    rate +
    '倍（' +
    (rate > 1 ? '有利' : rate < 1 ? '不利' : '等倍') +
    '）';
  byId('matrix').innerHTML = elements
    .map(
      (a) =>
        '<tr><th scope="row">' +
        badge(a) +
        '</th>' +
        elements
          .map((d) => {
            const value = multiplier(a.id, d.id);
            const style = { 2: 'strong-gain', 1.5: 'gain', 0.75: 'loss', 0.5: 'strong-loss', 1: 'even' }[
              value
            ];
            const marker = { 2: '↑↑', 1.5: '↑', 0.75: '↓', 0.5: '↓↓', 1: '' }[value];
            return (
              '<td class="' +
              style +
              (attack === a.id && defense === d.id ? ' selected' : '') +
              '"><span aria-hidden="true">' +
              marker +
              ' </span>' +
              value +
              '倍</td>'
            );
          })
          .join('') +
        '</tr>',
    )
    .join('');
}
for (const id of ['attack', 'defense']) byId(id).addEventListener('change', render);
render();
