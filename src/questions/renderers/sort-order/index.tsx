import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../../ui/i18n';
import { RubyLabel } from '../../../ui/RubyLabel';
import { displayText } from '../../../ui/ruby';
import type { QuestionRenderer } from '../../contracts';
import { Feedback } from '../shared/Feedback';
import { TimerBar } from '../shared/TimerBar';
import { sortOrderPayloadSchema, sortOrderScore, type SortOrderPayload } from './schema';

function View({
  payload,
  ctx,
  finish,
}: {
  payload: SortOrderPayload;
  ctx: Parameters<QuestionRenderer['mount']>[0];
  finish: (score: number, timedOut: boolean, order: string[], endedAt: number) => void;
}) {
  const [baseOrder, setBaseOrder] = useState(() => {
    const initial = payload.cards.map(({ id }) => id);
    if (initial.every((id, index) => id === payload.answer[index])) {
      [initial[0], initial[1]] = [initial[1]!, initial[0]!];
    }
    return initial;
  });
  const [picked, setPicked] = useState<string[]>([]);
  const order = [...picked, ...baseOrder.filter((id) => !picked.includes(id))];
  const latestOrder = useRef(order);
  latestOrder.current = order;
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);
  const ended = useRef(false);
  const timer = useRef<number | null>(null);
  const complete = (timedOut: boolean) => {
    if (ended.current) return;
    ended.current = true;
    const endedAt = performance.now();
    const next = timedOut ? 0 : sortOrderScore(order, payload.answer);
    setScore(next);
    setDone(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      finish(next, timedOut, order, endedAt);
    }, 900);
  };
  useEffect(() => {
    const abort = () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      else if (ended.current) return;
      ended.current = true;
      timer.current = null;
      finish(0, true, latestOrder.current, performance.now());
    };
    ctx.signal?.addEventListener('abort', abort);
    if (ctx.signal?.aborted) abort();
    return () => {
      ctx.signal?.removeEventListener('abort', abort);
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (done || target < 0 || target >= order.length) return;
    const next = [...order];
    const current = next[index]!;
    next[index] = next[target]!;
    next[target] = current;
    // 矢印で動かした後は、表示中の並びを新しい選択の基準にする。
    setBaseOrder(next);
    setPicked([]);
  };
  const pick = (id: string) => {
    if (ended.current) return;
    setPicked((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  };
  return (
    <div class="nq-q nq-q-sort-order">
      <TimerBar ms={ctx.timeLimitMs} running={!done} onTimeout={() => complete(true)} />
      <RubyLabel id="nq-question-prompt" class="nq-q-prompt" text={payload.prompt} grade={ctx.grade} as="p" />
      <div
        class={`nq-sort-cards nq-sort-${payload.direction}`}
        role="list"
        aria-describedby="nq-question-prompt"
      >
        {order.map((id, index) => {
          const card = payload.cards.find((item) => item.id === id)!;
          const selected = index < picked.length;
          return (
            <div
              class="nq-sort-card"
              key={id}
              role="listitem"
              aria-posinset={index + 1}
              aria-setsize={order.length}
            >
              <span class="nq-sort-moves">
                <button
                  type="button"
                  class="nq-btn"
                  aria-label={t('question.sortMoveEarlier', { name: displayText(card.text) })}
                  disabled={done || index === 0}
                  onClick={() => move(index, -1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  class="nq-btn"
                  aria-label={t('question.sortMoveLater', { name: displayText(card.text) })}
                  disabled={done || index === order.length - 1}
                  onClick={() => move(index, 1)}
                >
                  →
                </button>
              </span>
              <button
                type="button"
                class="nq-sort-pick"
                data-card-id={id}
                aria-pressed={selected}
                aria-label={t(selected ? 'question.sortUnpick' : 'question.sortPick', {
                  name: displayText(card.text),
                  position: selected ? index + 1 : picked.length + 1,
                })}
                disabled={done}
                onClick={() => pick(id)}
              >
                {card.image && <img src={ctx.assets.image(card.image)} alt="" />}
                <RubyLabel text={card.text} grade={ctx.grade} />
              </button>
            </div>
          );
        })}
      </div>
      <button type="button" class="nq-btn nq-sort-submit" disabled={done} onClick={() => complete(false)}>
        こたえる
      </button>
      {done && <Feedback kind={score >= 1 ? 'correct' : score > 0 ? 'partial' : 'wrong'} />}
    </div>
  );
}

export const sortOrderRenderer: QuestionRenderer = {
  type: 'sort-order',
  schema: sortOrderPayloadSchema,
  mount(ctx) {
    const payload = sortOrderPayloadSchema.parse(ctx.question.payload);
    const started = performance.now();
    return new Promise((resolve) =>
      render(
        <View
          payload={payload}
          ctx={ctx}
          finish={(score, timedOut, order, endedAt) => {
            render(null, ctx.container);
            resolve({
              questionId: ctx.question.id,
              score,
              timedOut,
              attempts: timedOut ? 0 : 1,
              timeMs: Math.round(endedAt - started),
              detail: { order },
            });
          }}
        />,
        ctx.container,
      ),
    );
  },
};
