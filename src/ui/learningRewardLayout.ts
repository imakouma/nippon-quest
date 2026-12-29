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
export function rewardTop(layer: HTMLElement, notice: HTMLElement): number | undefined {
  const stage = layer.getBoundingClientRect();
  if (!stage.height) return 18;
  const scale = stage.height / layer.offsetHeight;
  const box = notice.getBoundingClientRect();
  const gap = 12 * scale;
  const elements = [
    ...layer.querySelectorAll(indicators),
    ...layer.ownerDocument.querySelectorAll('body > .apple-enter, #nq-orientation-notice'),
  ];
  const occupied = elements
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width && r.height && r.left < box.right + gap && r.right > box.left - gap);
  const last = stage.bottom - box.height - 18 * scale;
  const below = occupied.map((r) => r.bottom + gap).sort((a, b) => a - b);
  const candidates = [
    stage.top + 18 * scale,
    ...(layer.querySelector('.nq-fhud') ? [...below, last] : [last, ...below]),
  ];
  const top = candidates.find(
    (y) =>
      y <= last &&
      y >= stage.top + gap &&
      occupied.every((r) => y >= r.bottom + gap || y + box.height + gap <= r.top),
  );
  return top === undefined ? undefined : (top - stage.top) / scale;
}
