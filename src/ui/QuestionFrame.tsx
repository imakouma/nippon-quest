import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { pauseLearningRewardNotices } from './learningRewardNotice';
import { displayText } from './ruby';
import { useModalFocus } from './useModalFocus';

const INITIAL_ANSWER =
  ':is(.nq-choice, .nq-q-input input, .nq-map-tap, .nq-btn:not(.nq-btn-speak)):not(:disabled)';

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
  useModalFocus(dialogRef, INITIAL_ANSWER, !embedded);
  useLayoutEffect(() => {
    const layer = dialogRef.current?.closest<HTMLElement>('#ui-layer');
    if (layer && !embedded) return pauseLearningRewardNotices(layer);
  }, [embedded]);
  // ask() は host へ直ちに問題を描画する。通常 effect まで待つと、重いCanvas描画中に
  // 問題が画面へ差し込まれないまま制限時間だけ進むため、DOM確定直後に同期して接続する。
  useLayoutEffect(() => {
    slot.current?.appendChild(host);
    host.dispatchEvent(new Event('nq-question-frame-attached'));
    // 画像を待っている間に枠へ移ったフォーカスだけ、描画後に回答欄へ移す。
    const observer = new MutationObserver(() => {
      const control = host.querySelector<HTMLElement>(INITIAL_ANSWER);
      if (!control) return;
      observer.disconnect();
      if (document.activeElement === dialogRef.current) control.focus();
    });
    observer.observe(host, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      host.remove();
    };
  }, [host]);
  return (
    <div
      ref={dialogRef}
      class={`nq-win nq-bq ${cls ?? ''}`}
      role={embedded ? 'group' : 'dialog'}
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
