import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

/** Standalone previews show the control inline when they have no shared question frame. */
export function QuestionHeaderPortal({
  slot,
  children,
}: {
  slot: 'timer' | 'speech';
  children: ComponentChildren;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const host = anchor.current?.closest('.nq-bq-slot');
    if (!host) return;
    const locate = () =>
      setTarget(host.closest('.nq-bq')?.querySelector<HTMLElement>(`.nq-bq-${slot}`) ?? null);
    locate();
    host.addEventListener('nq-question-frame-attached', locate);
    return () => host.removeEventListener('nq-question-frame-attached', locate);
  }, [slot]);

  return (
    <>
      <span ref={anchor} hidden />
      {target ? createPortal(children, target) : children}
    </>
  );
}
