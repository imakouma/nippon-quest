import { useEffect, useRef } from 'preact/hooks';
import type { VirtualStickDirection } from './VirtualStick';
import { t } from '../i18n';

const directions = [
  ['up', 'field.moveUp'],
  ['left', 'field.moveLeft'],
  ['right', 'field.moveRight'],
  ['down', 'field.moveDown'],
] as const;

export function DirectionPad({
  onDirection,
  onStep,
}: {
  onDirection: (direction: VirtualStickDirection | null) => void;
  onStep?: (direction: VirtualStickDirection | null) => void;
}) {
  const pointer = useRef<number | null>(null);
  const cancel = () => {
    pointer.current = null;
    onDirection(null);
    onStep?.(null);
  };
  useEffect(() => cancel, []);
  return (
    <div
      class="nq-direction-pad"
      role="group"
      aria-label={t('field.movePad')}
      onTouchStart={(event) => event.stopPropagation()}
    >
      {directions.map(([direction, label]) => (
        <button
          type="button"
          class={`nq-direction-pad-${direction}`}
          aria-label={t(label)}
          onClick={(event) => {
            if (event.detail === 0) onStep?.(direction);
          }}
          onKeyDown={(event) => {
            if (onStep && event.repeat && (event.key === 'Enter' || event.key === ' '))
              event.preventDefault();
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || pointer.current !== null) return;
            event.preventDefault();
            event.stopPropagation();
            pointer.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            // 更新の合間に指が離れても、最初の1歩は旋回が終わるまで保持する。
            onDirection(direction);
            onStep?.(direction);
          }}
          onPointerUp={(event) => {
            if (pointer.current !== event.pointerId) return;
            pointer.current = null;
            onDirection(null);
          }}
          onPointerCancel={(event) => {
            if (pointer.current === event.pointerId) cancel();
          }}
          onLostPointerCapture={(event) => {
            if (pointer.current === event.pointerId) cancel();
          }}
        >
          <span class="nq-direction-pad-arrow" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
