import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { existingAssetUrl } from '../../rendering/assetCatalog';
import { monsterAnimationSpec } from '../../rendering/monsterAnimation';
import type { MenuEntry } from '../../shared/menuModel';
import { t } from '../i18n';
import { PixelIcon } from '../PixelIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { BagFootprint } from './BagFootprint';

function ReferencePortrait({ src }: { src: string }) {
  return (
    <span class="nq-dex-travel-reference">
      <img src={src} alt="" />
    </span>
  );
}

function DexPortrait({ entry, pic }: { entry: MenuEntry; pic?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [animationFailed, setAnimationFailed] = useState(false);
  const spec = entry.known ? monsterAnimationSpec(entry.key) : undefined;
  const url = spec && existingAssetUrl(spec.path);
  useEffect(() => {
    if (!spec || !url || !canvas.current) return;
    const element = canvas.current;
    const context = element.getContext('2d');
    if (!context) {
      setAnimationFailed(true);
      return;
    }
    const image = new Image();
    let timer: number | undefined;
    image.onerror = () => setAnimationFailed(true);
    image.onload = () => {
      let index = 0;
      const columns = Math.floor(image.naturalWidth / spec.frameWidth);
      if (!columns || !spec.idle.length) {
        setAnimationFailed(true);
        return;
      }
      const draw = () => {
        const frame = spec.idle[index]!;
        context.clearRect(0, 0, spec.frameWidth, spec.frameHeight);
        context.drawImage(
          image,
          (frame % columns) * spec.frameWidth,
          Math.floor(frame / columns) * spec.frameHeight,
          spec.frameWidth,
          spec.frameHeight,
          0,
          0,
          spec.frameWidth,
          spec.frameHeight,
        );
        index = (index + 1) % spec.idle.length;
      };
      draw();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        timer = window.setInterval(draw, 200);
    };
    image.src = url;
    return () => {
      image.onload = null;
      image.onerror = null;
      window.clearInterval(timer);
    };
  }, [spec, url]);

  return (
    <div class={`nq-dex-travel-art ${entry.known ? '' : 'nq-menu-unknown-art'}`}>
      {spec && url && !animationFailed ? (
        <canvas width={spec.frameWidth} height={spec.frameHeight} ref={canvas} aria-hidden="true" />
      ) : entry.monsterRecord?.referenceSheet ? (
        <ReferencePortrait src={entry.monsterRecord.referenceSheet} />
      ) : (
        pic && <img src={pic} alt="" />
      )}
    </div>
  );
}

export function DexTravelRecord({
  entry,
  entries,
  pic,
  onClose,
  onSelect,
}: {
  entry: MenuEntry;
  entries: MenuEntry[];
  pic?: string;
  onClose: () => void;
  onSelect: (index: number) => void;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const memo = body?.querySelector<HTMLElement>('.nq-dex-travel-memo p');
    if (!body || !memo) return;
    const fit = () => {
      memo.style.fontSize = '';
      const available = body.getBoundingClientRect().bottom - memo.getBoundingClientRect().top;
      const height = memo.getBoundingClientRect().height;
      if (height <= available) return;
      const startingSize = Number.parseFloat(getComputedStyle(memo).fontSize);
      for (let size = startingSize - 1; size >= 8; size -= 1) {
        memo.style.fontSize = `${size}px`;
        if (memo.getBoundingClientRect().height <= available) break;
      }
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(body);
    return () => resize.disconnect();
  }, [entry]);
  const record = entry.monsterRecord!;
  const unknown = '？';
  const family = record.family
    .map((key) => entries.findIndex((candidate) => candidate.key === key))
    .filter((index) => index >= 0);
  return (
    <div class="nq-wmap-info nq-dex-info nq-dex-travel-record">
      <div class="nq-dex-record-head">
        <RubyLabel text={entry.right ?? ''} />
        <button type="button" class="nq-back" onClick={onClose}>
          × {t('ui.close')}
        </button>
      </div>
      <div class="nq-dex-travel-body" ref={bodyRef}>
        <div class="nq-dex-travel-portrait">
          <DexPortrait key={entry.key} entry={entry} pic={pic} />
          {family.length > 1 && (
            <div class="nq-dex-travel-family" aria-label={displayText(t('field.dexEvolutionLabel'))}>
              {family.map((index, step) => {
                const form = entries[index]!;
                return (
                  <span key={form.key}>
                    {step > 0 && <span aria-hidden="true">→</span>}
                    <button
                      type="button"
                      aria-current={form.key === entry.key ? 'step' : undefined}
                      aria-label={`${form.right ?? ''} ${displayText(form.name)}`}
                      class={form.known ? '' : 'nq-menu-unknown-art'}
                      onClick={() => onSelect(index)}
                    >
                      {form.monsterRecord?.referenceSheet ? (
                        <ReferencePortrait src={form.monsterRecord.referenceSheet} />
                      ) : (
                        <img src={form.getIcon?.()} alt="" />
                      )}
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
        <div class="nq-dex-travel-copy">
          <div class="nq-dex-travel-name">
            {entry.known ? <PixelIcon name={`el-${record.element}`} scale={2} /> : <span>{unknown}</span>}
            <RubyLabel text={entry.known ? entry.name : unknown} />
          </div>
          <dl class="nq-dex-travel-facts">
            {record.facts.map(({ label, value }) => (
              <div key={label}>
                <RubyLabel as="dt" text={label} />
                <RubyLabel as="dd" text={entry.known ? value : unknown} />
              </div>
            ))}
            <div class="nq-dex-travel-size">
              <RubyLabel as="dt" text={t('field.dexBagSizeLabel')} />
              <dd>{entry.known && entry.bagSize ? <BagFootprint size={entry.bagSize} /> : unknown}</dd>
            </div>
          </dl>
          <section class="nq-dex-travel-memo">
            <RubyLabel as="h3" text={t('field.dexObservationLabel')} />
            <RubyLabel as="p" text={entry.blurb ?? unknown} />
          </section>
        </div>
      </div>
    </div>
  );
}
