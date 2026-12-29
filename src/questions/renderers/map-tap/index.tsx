import { h, render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { QuestionRenderer, RendererContext } from '../../contracts';
import { t } from '../../../ui/i18n';
import { RubyLabel } from '../../../ui/RubyLabel';
import { stripRuby } from '../../../ui/ruby';
import { Feedback } from '../shared/Feedback';
import { ReviewFeedback, usesBattleReview } from '../shared/ReviewFeedback';
import { TimerBar } from '../shared/TimerBar';
import { mapTapPayloadSchema, mapTapScore, type MapTapPayload } from './schema';
function drawnMapRect(image: HTMLImageElement) {
  const { left, top, width, height } = image.getBoundingClientRect();
  if (!image.naturalWidth || !image.naturalHeight || !width || !height) return null;
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const drawnWidth = image.naturalWidth * scale;
  const drawnHeight = image.naturalHeight * scale;
  return {
    left: left + (width - drawnWidth) / 2,
    top: top + (height - drawnHeight) / 2,
    width: drawnWidth,
    height: drawnHeight,
  };
}

function View({
  ctx,
  p,
  onDone,
}: {
  ctx: RendererContext;
  p: MapTapPayload;
  onDone: (x: number, y: number, t: boolean, answeredAt?: number) => void;
}) {
  const review = usesBattleReview(ctx);
  const [pick, setPick] = useState<{ x: number; y: number; timedOut: boolean; answeredAt: number } | null>(
    null,
  );
  const [cursor, setCursor] = useState({ x: 50, y: 50 });
  const imageRef = useRef<HTMLImageElement>(null);
  const [mapArea, setMapArea] = useState({ left: 0, top: 0, width: '100%', height: '100%' });
  const updateMapArea = () => {
    const image = imageRef.current;
    const button = image?.parentElement;
    const rect = image && drawnMapRect(image);
    if (!rect || !button?.offsetWidth || !button.offsetHeight) return;
    const frame = button.getBoundingClientRect();
    const scaleX = frame.width / button.offsetWidth;
    const scaleY = frame.height / button.offsetHeight;
    if (!scaleX || !scaleY) return;
    setMapArea({
      left: (rect.left - frame.left) / scaleX - button.clientLeft,
      top: (rect.top - frame.top) / scaleY - button.clientTop,
      width: `${rect.width / scaleX}px`,
      height: `${rect.height / scaleY}px`,
    });
  };
  useEffect(() => {
    const image = imageRef.current;
    if (!image || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateMapArea);
    observer.observe(image);
    if (image.parentElement) observer.observe(image.parentElement);
    return () => observer.disconnect();
  }, []);
  const phase = useRef<'answering' | 'feedback' | 'done'>('answering');
  const timer = useRef<number | null>(null);
  const commit = (answer: NonNullable<typeof pick>) => {
    if (phase.current !== 'feedback') return;
    phase.current = 'done';
    onDone(answer.x, answer.y, answer.timedOut, answer.answeredAt);
  };
  const finish = (x: number, y: number, timedOut = false) => {
    if (phase.current !== 'answering') return;
    phase.current = 'feedback';
    const answer = { x, y, timedOut, answeredAt: performance.now() };
    setPick(answer);
    if (!review) timer.current = window.setTimeout(() => commit(answer), 900);
  };
  useEffect(() => {
    const abort = () => {
      if (phase.current === 'done') return;
      phase.current = 'done';
      if (timer.current !== null) window.clearTimeout(timer.current);
      onDone(-100, -100, true);
    };
    ctx.signal?.addEventListener('abort', abort);
    if (ctx.signal?.aborted) abort();
    return () => {
      ctx.signal?.removeEventListener('abort', abort);
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);
  if (review && pick) {
    return (
      <ReviewFeedback
        kind={pick.timedOut ? 'timeout' : mapTapScore(p, pick.x, pick.y) === 1 ? 'correct' : 'wrong'}
        explanation={ctx.question.explanation}
        grade={ctx.grade}
        onNext={() => commit(pick)}
      />
    );
  }
  const cursorPosition = t('question.mapTapPosition', {
    x: Math.round(cursor.x),
    y: Math.round(cursor.y),
  });
  return (
    <div class="nq-q">
      <TimerBar ms={ctx.timeLimitMs} running={!pick} onTimeout={() => finish(-100, -100, true)} />
      <div id="nq-question-prompt" class="nq-q-prompt">
        <RubyLabel text={p.prompt} grade={ctx.grade} as="p" />
      </div>
      <button
        class="nq-map-tap"
        aria-label={`${stripRuby(p.prompt, 'kana')} ${t('question.mapTapMap')}`}
        aria-describedby="nq-question-prompt nq-map-tap-instruction nq-map-tap-position"
        disabled={!!pick}
        onClick={(e) => {
          if (e.detail === 0) {
            finish(cursor.x, cursor.y);
            return;
          }
          const r = imageRef.current && drawnMapRect(imageRef.current);
          if (!r) return;
          const next = {
            x: ((e.clientX - r.left) / r.width) * 100,
            y: ((e.clientY - r.top) / r.height) * 100,
          };
          if (next.x < 0 || next.x > 100 || next.y < 0 || next.y > 100) return;
          setCursor(next);
          finish(next.x, next.y);
        }}
        onKeyDown={(event) => {
          if (pick) return;
          const delta =
            event.key === 'ArrowLeft'
              ? [-5, 0]
              : event.key === 'ArrowRight'
                ? [5, 0]
                : event.key === 'ArrowUp'
                  ? [0, -5]
                  : event.key === 'ArrowDown'
                    ? [0, 5]
                    : null;
          if (delta) {
            event.preventDefault();
            setCursor((current) => ({
              x: Math.max(0, Math.min(100, current.x + delta[0]!)),
              y: Math.max(0, Math.min(100, current.y + delta[1]!)),
            }));
            return;
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            finish(cursor.x, cursor.y);
          }
        }}
      >
        <img ref={imageRef} src={ctx.assets.image(p.image)} alt="" onLoad={updateMapArea} />
        <span class="nq-map-marker-area" aria-hidden="true" style={mapArea}>
          {!pick && (
            <span
              class="nq-map-cursor"
              aria-hidden="true"
              style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
            />
          )}
          {pick && (
            <span class="nq-map-pick" aria-hidden="true" style={{ left: `${pick.x}%`, top: `${pick.y}%` }} />
          )}
        </span>
      </button>
      <span id="nq-map-tap-instruction" class="nq-visually-hidden">
        {t('question.mapTapInstruction')}
      </span>
      <span
        id="nq-map-tap-position"
        class="nq-visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {cursorPosition}
      </span>
      {pick && <Feedback kind={mapTapScore(p, pick.x, pick.y) === 1 ? 'correct' : 'wrong'} />}
    </div>
  );
}
export const mapTapRenderer: QuestionRenderer = {
  type: 'map-tap',
  schema: mapTapPayloadSchema,
  mount(ctx) {
    const p = mapTapPayloadSchema.parse(ctx.question.payload);
    const start = performance.now();
    return new Promise((resolve) =>
      render(
        h(View, {
          ctx,
          p,
          onDone: (x, y, t, answeredAt) => {
            render(null, ctx.container);
            resolve({
              questionId: ctx.question.id,
              score: t ? 0 : mapTapScore(p, x, y),
              timeMs: Math.round((answeredAt ?? performance.now()) - start),
              attempts: t ? 0 : 1,
              timedOut: t,
              detail: { x, y },
            });
          },
        }),
        ctx.container,
      ),
    );
  },
};
