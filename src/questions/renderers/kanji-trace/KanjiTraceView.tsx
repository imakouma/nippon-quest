import { MenuIcon } from '../../../ui/MenuIcon';
import { useEffect, useRef, useState } from 'preact/hooks';

import { t } from '../../../ui/i18n';
import { RubyLabel } from '../../../ui/RubyLabel';
import type { RendererContext } from '../../contracts';
import { Feedback, type FeedbackKind } from '../shared/Feedback';
import { ReviewFeedback, usesBattleReview } from '../shared/ReviewFeedback';
import { TimerBar } from '../shared/TimerBar';
import { QuestionHeaderPortal } from '../shared/QuestionHeaderPortal';
import type { KanjiTracePayload } from './schema';
import { TraceCanvas } from './TraceCanvas';
import type { WritingData } from './writingAssessment';

export interface KanjiTraceDone {
  score: number;
  timedOut: boolean;
  attempts: number;
  answeredAt: number;
  match?: number;
  chosen?: string | null;
}

interface Props {
  writing?: WritingData;
  payload: KanjiTracePayload;
  ctx: RendererContext;
  order: string[];
  onDone: (result: KanjiTraceDone) => void;
}

export function KanjiTraceView({ payload, ctx, order, onDone, writing }: Props) {
  const review = usesBattleReview(ctx);
  const reading = payload.mode === 'reading';
  const strokes = writing?.[payload.kanji]?.length ?? payload.strokeCount ?? 0;
  const timeLimitMs =
    reading || ctx.timeLimitMs === 0 ? ctx.timeLimitMs : Math.max(ctx.timeLimitMs, (8 + strokes * 2) * 1000);
  const [clock, setClock] = useState(() => ({
    since: performance.now(),
    remaining: timeLimitMs,
    reviewMs: 0,
  }));
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [result, setResult] = useState<KanjiTraceDone | null>(null);
  const phase = useRef<'writing' | 'feedback' | 'finished'>('writing');
  const writingAttempts = useRef(0);
  const completionTimer = useRef<number | null>(null);

  const finish = (answer: KanjiTraceDone) => {
    if (phase.current === 'finished') return;
    phase.current = 'finished';
    if (completionTimer.current !== null) window.clearTimeout(completionTimer.current);
    onDone(answer);
  };
  const complete = (next: Omit<KanjiTraceDone, 'timedOut' | 'answeredAt'>, timedOut = false) => {
    if (phase.current !== 'writing') return;
    phase.current = 'feedback';
    const finished = {
      ...next,
      score: timedOut ? 0 : next.score,
      timedOut,
      answeredAt: performance.now() - clock.reviewMs,
    };
    setResult(finished);
    if (!review) completionTimer.current = window.setTimeout(() => finish(finished), 900);
  };

  useEffect(() => {
    const onAbort = () =>
      finish({ score: 0, timedOut: true, attempts: writingAttempts.current, answeredAt: performance.now() });
    ctx.signal?.addEventListener('abort', onAbort);
    if (ctx.signal?.aborted) onAbort();
    return () => {
      ctx.signal?.removeEventListener('abort', onAbort);
      if (completionTimer.current !== null) window.clearTimeout(completionTimer.current);
    };
  }, [ctx.signal]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (payload.mode !== 'reading' || result) return;
      const choice = order[Number(event.key) - 1];
      if (choice) complete({ score: choice === payload.answer ? 1 : 0, attempts: 1, chosen: choice });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const feedback: FeedbackKind = result?.timedOut
    ? 'timeout'
    : (result?.score ?? 0) >= 1
      ? 'correct'
      : (result?.score ?? 0) > 0
        ? 'partial'
        : 'wrong';

  if (review && result)
    return (
      <ReviewFeedback
        kind={feedback}
        explanation={ctx.question.explanation}
        grade={ctx.grade}
        onNext={() => finish(result)}
      />
    );
  if (retryAt !== null)
    return (
      <ReviewFeedback
        retry
        kind="wrong"
        explanation={ctx.question.explanation}
        grade={ctx.grade}
        onNext={() => {
          // Reopening the canvas starts a new timer. Carry only the unspent writing time forward.
          const now = performance.now();
          setClock({
            since: now,
            remaining: clock.remaining === 0 ? 0 : Math.max(1, clock.remaining - (retryAt - clock.since)),
            reviewMs: clock.reviewMs + now - retryAt,
          });
          setRetryAt(null);
        }}
      />
    );
  return (
    <div class={`nq-q nq-q-kanji-trace nq-kt-${payload.mode}`}>
      <TimerBar
        ms={clock.remaining}
        running={!result}
        onTimeout={() => complete({ score: 0, attempts: writingAttempts.current, chosen: null }, true)}
      />
      <div id="nq-question-prompt" class="nq-q-prompt">
        <p>
          <RubyLabel
            text={t(reading ? 'question.kanjiTraceReadingPrompt' : 'question.kanjiTracePrompt')}
            grade={ctx.grade}
          />
          {!reading && payload.strokeCount && (
            <span class="nq-kt-strokes">{t('question.kanjiTraceStrokes', { n: payload.strokeCount })}</span>
          )}
        </p>
        {!reading && (
          <QuestionHeaderPortal slot="speech">
            <button
              type="button"
              class="nq-btn nq-btn-speak"
              aria-label={t('question.speak')}
              onClick={() => ctx.speak(payload.reading)}
            >
              <MenuIcon name="sound" size={24} />
            </button>
          </QuestionHeaderPortal>
        )}
      </div>
      {reading && <div class="nq-kt-big">{payload.kanji}</div>}
      {payload.hintWord && !reading && (
        <RubyLabel class="nq-kt-hint" text={payload.hintWord} grade={ctx.grade} as="p" />
      )}
      {reading ? (
        <div class={`nq-q-choices nq-q-choices-${order.length}`}>
          {order.map((choice, index) => {
            const state = result
              ? choice === payload.answer
                ? 'correct'
                : choice === result.chosen
                  ? 'chosen'
                  : 'dim'
              : 'idle';
            return (
              <button
                key={choice}
                type="button"
                class={`nq-btn nq-choice nq-choice-${state}`}
                aria-keyshortcuts={String(index + 1)}
                aria-describedby="nq-question-prompt"
                disabled={!!result}
                onClick={() =>
                  complete({ score: choice === payload.answer ? 1 : 0, attempts: 1, chosen: choice })
                }
              >
                <span class="nq-choice-key">{index + 1}</span>
                <RubyLabel class="nq-choice-content" text={choice} grade={ctx.grade} />
              </button>
            );
          })}
        </div>
      ) : (
        <TraceCanvas
          writing={writing}
          payload={payload}
          ctx={ctx}
          disabled={!!result}
          onReview={review ? () => setRetryAt(performance.now()) : undefined}
          onAttempt={() => {
            writingAttempts.current += 1;
          }}
          onSubmit={(score, match) => complete({ score, match, attempts: writingAttempts.current })}
        />
      )}
      {result && <Feedback kind={feedback} />}
    </div>
  );
}
