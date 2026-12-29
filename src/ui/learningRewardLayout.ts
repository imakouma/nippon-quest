// フィールドは画面を閉じても空のルートが残る。戦闘の通常コマンドと下部の
// メッセージは出したままにできるので、全面を使う画面・演出と分ける。
const overlays = [
  '.nq-root-dialogue > *',
  '.nq-root-travel > *',
  '.nq-root-title > *',
  '.nq-root-fx > *',
  '.nq-loading',
  '.nq-error',
  '.orchard-selection',
  '.nq-orchard-entrance',
  '.nq-menu',
  '.nq-result-wrap',
  '.nq-banner',
  '.nq-dex-celebration',
  '.nq-pop',
].join(',');

export function rewardBlocked(layer: HTMLElement, game: HTMLElement | null) {
  if (
    layer.querySelector(overlays) ||
    game?.querySelector('.nq-loading') ||
    layer.ownerDocument.querySelector('body > dialog[open]')
  )
    return true;
  // 宿屋などでは会話と会話の間に暗転する。戦闘中は背後のフィールドの入力待ちを無視する。
  return !!layer.querySelector('.nq-fhud') && !!game?.querySelector('canvas[data-input-ready="false"]');
}

const indicators = [
  '.nq-fhud > *',
  '.nq-quest-objective',
  '.orchard-toggle',
  '.orchard-plates .status',
  '.nq-foe',
  '.nq-ally',
  '.nq-combo',
  '.nq-box',
  '.nq-cmdwin',
  '.nq-command-notice > *',
  '.nq-charge-dock',
].join(',');

/** 画面の拡大率に合わせて上端・下端や、表示物のすぐ下の空きを探す。 */
export function rewardPosition(layer: HTMLElement, notice: HTMLElement) {
  const stage = layer.getBoundingClientRect();
  if (!stage.height) return { left: '50%', top: '18px' };
  const scale = stage.height / layer.offsetHeight;
  const box = notice.getBoundingClientRect();
  const gap = 12 * scale;
  const elements = [
    ...layer.querySelectorAll(indicators),
    ...layer.ownerDocument.querySelectorAll('body > .apple-enter, #nq-orientation-notice'),
  ];
  const occupied = elements.map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
  const edge = 18 * scale;
  const first = stage.top + edge;
  const last = stage.bottom - box.height - edge;
  const center = stage.left + (stage.width - box.width) / 2;
  const battle = layer.querySelector('.nq-battle');
  // 戦闘の中央にはDOMで計測できない3Dキャラクターがいる。上下の端だけを使う。
  const columns = battle ? [center, stage.right - edge - box.width, stage.left + edge] : [center];
  const rows = [first, last];
  if (!battle) {
    const below = occupied.map((r) => r.bottom + gap).sort((a, b) => a - b);
    rows.splice(layer.querySelector('.nq-fhud') ? 1 : 2, 0, ...below);
  }
  for (const y of rows) {
    if (y < first || y > last) continue;
    for (const x of columns) {
      if (x < stage.left || x + box.width > stage.right) continue;
      const fits = occupied.every(
        (r) =>
          x >= r.right + gap ||
          x + box.width + gap <= r.left ||
          y >= r.bottom + gap ||
          y + box.height + gap <= r.top,
      );
      if (fits)
        return {
          left: (x + box.width / 2 - stage.left) / scale + 'px',
          top: (y - stage.top) / scale + 'px',
        };
    }
  }
}
