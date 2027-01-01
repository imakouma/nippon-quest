import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { walkDirection, type WalkDirection } from '../../shared/walkDirection';

export type VirtualStickDirection = WalkDirection;

export function virtualStickDirection(x: number, y: number, deadZone = 0.22): VirtualStickDirection | null {
  if (Math.hypot(x, y) < deadZone) return null;
  return walkDirection(x, y);
}

type StickEvent = JSX.TargetedPointerEvent<HTMLDivElement>;

export function VirtualStick({
  label,
  onDirection,
  onStep,
}: {
  label: string;
  onStep?: (direction: VirtualStickDirection | null) => void;
  onDirection: (direction: VirtualStickDirection | null) => void;
}) {
  const pointerId = useRef<number | null>(null);
  const lastDirection = useRef<VirtualStickDirection | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  useEffect(
    () => () => {
      onDirection(null);
      onStep?.(null);
    },
    [],
  );

  const update = (event: StickEvent): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = Math.max(1, rect.width * 0.32);
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / length : 1;
    const x = (dx * scale) / radius;
    const y = (dy * scale) / radius;
    setOffset({ x, y });
    const direction = virtualStickDirection(x, y);
    onDirection(direction);
    // 同じ方向の微小な指の動きでは、消費済みの1歩を再予約しない。
    if (direction !== lastDirection.current) onStep?.(direction);
    lastDirection.current = direction;
  };

  const release = (event: StickEvent): void => {
    if (pointerId.current !== event.pointerId) return;
    pointerId.current = null;
    lastDirection.current = null;
    if (event.type !== 'pointerup') onStep?.(null);
    setOffset({ x: 0, y: 0 });
    setActive(false);
    onDirection(null);
  };

  return (
    <div
      class={`nq-virtual-stick ${active ? 'is-active' : ''}`}
      role="group"
      aria-label={label}
      // Phaser also listens for window touchstart; the stick owns this gesture.
      onTouchStart={(event) => event.stopPropagation()}
      onPointerDown={(event) => {
        if (event.button !== 0 || pointerId.current !== null) return;
        event.preventDefault();
        pointerId.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        setActive(true);
        update(event);
      }}
      onPointerMove={(event) => {
        if (pointerId.current === event.pointerId) update(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span class="nq-virtual-stick-cross" aria-hidden="true" />
      <span
        class="nq-virtual-stick-knob"
        aria-hidden="true"
        style={{ transform: `translate(calc(-50% + ${offset.x * 76}%), calc(-50% + ${offset.y * 76}%))` }}
      />
    </div>
  );
}
