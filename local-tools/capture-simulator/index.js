import {
  musubiDamaChance,
  musubiDamaMultiplier,
  talismanBaseRate,
  talismanScoreFactor,
} from '../../src/core/battle/musubiDama';
import { castPortrait } from '../../src/ui/orchardBattle/castAtlas';
import { iconUrl } from '../../src/rendering/icons';
import { setAssetCatalog } from '../../src/rendering/assetCatalog';
import { bundledFetchReader, loadContent } from '../../src/core/content/loader';
import { itemIconUrl } from '../../src/rendering/itemIcons';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const [content, catalog] = await Promise.all([
  loadContent(bundledFetchReader(base + '/content')),
  fetch(base + '/assets/catalog.json').then((response) => response.json()),
]);
setAssetCatalog(catalog, base);
const elements = {
  hino: '炎',
  mizu: '水',
  mori: '木',
  tsuchi: '土',
  denki: '電気',
  esper: 'エスパー',
  kaze: '風',
  hikari: '光',
  yami: '闇',
  none: '無属性',
};
const subjects = {
  kokugo: '国語',
  sansu: '算数',
  rika: '理科',
  shakai: '社会',
  seikatsu: '生活',
  eigo: '英語',
};
const cards = [
  ['musubi-dama', '知識のふだ'],
  ['kizuna-musubi-dama', 'きずなのふだ'],
  ['kiwami-musubi-dama', 'きわみのふだ'],
  ...Object.entries(subjects).map(([key, name]) => ['knowledge-talisman-' + key, name + 'のふだ', key]),
];
const byId = (id) => document.getElementById(id);
const monsters = [...content.monsters.values()]
  .filter((monster) => !monster.isBoss && monster.recruitRate > 0)
  .sort(
    (left, right) =>
      Number(right.id === 'aomori-ringoron') - Number(left.id === 'aomori-ringoron') ||
      left.id.localeCompare(right.id),
  );
const picker = byId('monster');
for (const { id, name, area } of monsters) {
  const option = new Option(name + (area === 'aomori' ? '（青森）' : ''), id);
  picker.add(option);
}
function updateMonster() {
  const monster = monsters.find(({ id }) => id === picker.value);
  const { name, element } = monster;
  const portrait = byId('portrait');
  Object.assign(portrait.style, castPortrait(monster.id));
  portrait.setAttribute('aria-label', name.replace(/\[[^\]]*\]/g, ''));
  const badge = byId('element');
  badge.src = iconUrl('el-' + element);
  badge.alt = elements[element] ?? element;
  badge.title = badge.alt;
}
function update() {
  const monster = monsters.find(({ id }) => id === picker.value);
  const { recruitRate, subjectAffinity: subject } = monster;
  const baseRate = talismanBaseRate(recruitRate);
  const hp = Number(byId('hp').value),
    score = Number(byId('score').value),
    time = Number(byId('time').value);
  byId('base').textContent = '基礎捕獲率 ' + Math.round(baseRate * 100) + '%';
  byId('hpValue').textContent = hp + '%';
  byId('scoreValue').textContent = score + '%（係数 ' + talismanScoreFactor(score / 100).toFixed(2) + '）';
  byId('timeValue').textContent = time + '秒';
  byId('results').innerHTML = cards
    .map(([key, name, cardSubject], index) => {
      const multiplier = musubiDamaMultiplier('common-' + key, subject);
      const rate =
        musubiDamaChance({
          baseRate,
          hpRatio: hp / 100,
          score: score / 100,
          timeMs: time * 1000,
          timeLimitScale: Number(byId('scale').value),
          multiplier,
        }) * 100;
      return (
        (index === 3 ? '<div class="group">教科別の札</div>' : '') +
        '<div class="row"><img alt="" src="' +
        itemIconUrl(content.items.get('common-' + key)) +
        '"><div>' +
        name +
        '<small>' +
        (cardSubject === subject && cardSubject ? '教科一致 · ' : '') +
        multiplier +
        '倍</small><progress aria-label="' +
        name +
        'の捕獲率" value="' +
        rate +
        '" max="100"></progress></div><strong class="rate">' +
        rate.toFixed(1) +
        '%</strong></div>'
      );
    })
    .join('');
}
for (const id of ['monster', 'hp', 'score', 'time', 'scale']) byId(id).addEventListener('input', update);
picker.addEventListener('input', updateMonster);
updateMonster();
update();
