import { t } from '../i18n';

export function BagFootprint({ size }: { size: { w: number; h: number } }) {
  const count = size.w * size.h;
  return (
    <span
      class={`nq-dex-bag-size nq-dex-bag-${size.w}x${size.h}`}
      aria-label={t('field.bagCost', { n: count })}
    >
      <span class="nq-dex-bag-cells" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <i key={index} />
        ))}
      </span>
    </span>
  );
}
