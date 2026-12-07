import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { displayText } from './ruby';
import { useModalFocus } from './useModalFocus';

export interface QuestionFrameProps {
  host: HTMLElement;
  title: string;
  aside?: ComponentChildren;
  embedded?: boolean;
  class?: string;
}

export function QuestionFrame({ host, title, aside, embedded = false, class: cls }: QuestionFrameProps) {
  const slot = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(dialogRef, '.nq-choice, .nq-q-input input, .nq-map-tap, .nq-btn', !embedded);
  // ask() は host へ直ちに問題を描画する。通常 effect まで待つと、重いCanvas描画中に
  // 問題が画面へ差し込まれないまま制限時間だけ進むため、DOM確定直後に同期して接続する。
  useLayoutEffect(() => {
    slot.current?.appendChild(host);
    host.dispatchEvent(new Event('nq-question-frame-attached'));
    return () => host.remove();
  }, [host]);
  return (
    <div
      ref={dialogRef}
      class={`nq-win nq-bq ${cls ?? ''}`}
      role={embedded ? 'region' : 'dialog'}
      aria-modal={embedded ? undefined : true}
      aria-label={displayText(title)}
      tabindex={-1}
    >
      <div class="nq-bq-head">
        <div class="nq-bq-timer" />
        <div class="nq-bq-speech" />
        {aside}
      </div>
      <div class="nq-bq-host" ref={slot} />
    </div>
  );
}
