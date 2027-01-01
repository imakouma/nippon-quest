import './collectionPicture.css';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { showRelief } from '../../rendering/collection/portrait';

export function CollectionPicture({
  src,
  className = '',
  active = true,
  onError,
}: {
  src: string;
  className?: string;
  active?: boolean;
  onError?: () => void;
}) {
  const output = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (active && output.current) return showRelief(src, output.current);
  }, [src, active]);
  return (
    <span class={'nq-collection-picture ' + className} aria-hidden="true">
      <img src={src} alt="" onError={onError} />
      {active && <canvas ref={output} hidden />}
    </span>
  );
}
