import { castPortrait } from './castAtlas';

export function MonsterThumbnail({ id, className = '' }: { id: string; className?: string }) {
  const style = castPortrait(id);
  if (!style) return null;
  return (
    <span
      class={`nq-model-thumb ${className}`}
      data-model-thumb={id}
      style={{
        ...style,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'auto',
        display: 'inline-block',
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    />
  );
}
