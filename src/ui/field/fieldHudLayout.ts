type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

// 設定した位置を優先し、重なる場合だけ他の部品のすぐ隣に寄せる。
function nearest(box: DOMRect, stage: Box, occupied: Box[], gap: number) {
  const { width, height } = box;
  const xs = [box.left, stage.left, stage.right - width];
  const ys = [box.top, stage.top, stage.bottom - height];
  for (const other of occupied) {
    xs.push(other.left - gap - width, other.right + gap);
    ys.push(other.top - gap - height, other.bottom + gap);
  }
  let best: Box = box;
  let distance = Infinity;
  for (const left of xs) {
    const right = left + width;
    if (left < stage.left || right > stage.right) continue;
    for (const top of ys) {
      const bottom = top + height;
      if (top < stage.top || bottom > stage.bottom) continue;
      const d = (left - box.left) ** 2 + (top - box.top) ** 2;
      if (d >= distance) continue;
      if (
        occupied.some(
          (r) => left < r.right + gap && right > r.left - gap && top < r.bottom + gap && bottom > r.top - gap,
        )
      )
        continue;
      best = { left, top, right, bottom };
      if (!d) return best;
      distance = d;
    }
  }
  return best;
}

export function watchFieldControls(hud: HTMLElement) {
  const layer = hud.closest<HTMLElement>('#ui-layer');
  if (!layer || typeof ResizeObserver === 'undefined') return;
  const fixed = [...hud.querySelectorAll('.nq-fhud-map, .nq-fhud-right')];
  const controls = ['.nq-virtual-stick, .nq-direction-pad', '.nq-context-action', '.nq-quest-direction']
    .map((s) => hud.querySelector<HTMLElement>(s))
    .filter((el): el is HTMLElement => !!el);
  const place = () => {
    const stage = layer.getBoundingClientRect();
    if (!stage.width) return;
    const scale = stage.width / layer.offsetWidth;
    const occupied: Box[] = fixed.map((el) => el.getBoundingClientRect());
    const enter = hud.ownerDocument.querySelector('body > .apple-enter');
    if (enter) occupied.push(enter.getBoundingClientRect());
    for (const el of controls) el.style.translate = '';
    const boxes = controls.map((el) => ({ el, box: el.getBoundingClientRect() }));
    boxes.forEach(({ el, box }) => {
      if (!box.width || !box.height) return;
      const spot = nearest(box, stage, occupied, 12 * scale);
      occupied.push(spot);
      if (spot.left !== box.left || spot.top !== box.top)
        el.style.translate = `${(spot.left - box.left) / scale}px ${(spot.top - box.top) / scale}px`;
    });
  };
  const size = new ResizeObserver(place);
  for (const el of [...fixed, ...controls]) size.observe(el);
  // 町の「はいる」は画面の外側に付け外しされる。端末回転後の拡大率の確定も待つ。
  const viewport = new MutationObserver(place);
  viewport.observe(hud.ownerDocument.body, { childList: true });
  viewport.observe(layer, { attributes: true, attributeFilter: ['style'] });
  place();
  return () => {
    size.disconnect();
    viewport.disconnect();
  };
}
