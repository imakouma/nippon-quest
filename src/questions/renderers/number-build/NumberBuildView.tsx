import { MenuIcon } from '../../../ui/MenuIcon';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { RendererContext } from '../../contracts';
import { t } from '../../../ui/i18n';
import { RubyLabel } from '../../../ui/RubyLabel';
import { stripRuby } from '../../../ui/ruby';
import { Feedback } from '../shared/Feedback';
import { TimerBar } from '../shared/TimerBar';
import { QuestionHeaderPortal } from '../shared/QuestionHeaderPortal';
import { numberBuildScore, type NumberBuildPayload } from './schema';

interface Props {
  ctx: RendererContext;
  payload: NumberBuildPayload;
  onDone: (r: { score: number; timedOut: boolean; value: number; answeredAt: number }) => void;
}

export function splitPlaceValue(value: number): { tens: number; ones: number } {
  const whole = Math.max(0, Math.floor(value));
  return { tens: Math.floor(whole / 10), ones: whole % 10 };
}

export function numberLineTicks(min: number, max: number, step: number): number[] {
  const steps = Math.round((max - min) / step);
  const stride = steps <= 20 ? 1 : Math.ceil(steps / 10);
  const ticks = Array.from({ length: Math.floor(steps / stride) + 1 }, (_, index) =>
    Number((min + index * stride * step).toFixed(10)),
  );
  if (ticks.at(-1) !== max) ticks.push(max);
  return ticks;
}

export function NumberBuildView({ ctx, payload, onDone }: Props) {
  const initial = payload.mode === 'numberline' ? payload.min : 0;
  const [value, setValue] = useState(initial);
  const [digits, setDigits] = useState('');
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);
  const doneRef = useRef(false);
  const completionTimer = useRef<number | null>(null);

  const current = payload.mode === 'keypad' ? Number(digits || '0') : value;
  const placeValue = splitPlaceValue(current);
  const ticks = payload.mode === 'numberline' ? numberLineTicks(payload.min, payload.max, payload.step) : [];
  const appleImage = ctx.question.tags?.includes('theme:ringo')
    ? ctx.assets.image('questions/eigo/apple.png')
    : undefined;
  const finish = (timedOut: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const answeredAt = performance.now();
    const nextScore = timedOut ? 0 : numberBuildScore(payload, current);
    setScore(nextScore);
    setDone(true);
    completionTimer.current = window.setTimeout(() => {
      completionTimer.current = null;
      onDone({ score: nextScore, timedOut, value: current, answeredAt });
    }, 1100);
  };

  const cancel = () => {
    if (completionTimer.current !== null) window.clearTimeout(completionTimer.current);
    else if (doneRef.current) return;
    doneRef.current = true;
    completionTimer.current = null;
    onDone({ score: 0, timedOut: true, value: current, answeredAt: performance.now() });
  };

  const typeDigit = (digit: string) => {
    if (done || payload.mode !== 'keypad') return;
    if (digits.length < payload.maxDigits && !(digits === '0' && digit === '0'))
      setDigits(digits === '0' ? digit : digits + digit);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (done) return;
      if (
        event.key === 'Enter' &&
        event.target instanceof HTMLElement &&
        event.target.closest('button, input, select, textarea, [contenteditable="true"]')
      )
        return;
      if (
        payload.mode === 'numberline' &&
        event.target instanceof HTMLInputElement &&
        event.target.type === 'range'
      )
        return;
      if (payload.mode === 'keypad' && /^\d$/.test(event.key)) typeDigit(event.key);
      else if (payload.mode === 'keypad' && (event.key === 'Backspace' || event.key === 'Delete'))
        setDigits((text) => text.slice(0, -1));
      else if (event.key === 'Enter') finish(false);
      else if (payload.mode === 'numberline' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight'))
        setValue((n) =>
          Math.max(
            payload.min,
            Math.min(payload.max, n + (event.key === 'ArrowLeft' ? -payload.step : payload.step)),
          ),
        );
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const onAbort = () => cancel();
    ctx.signal?.addEventListener('abort', onAbort);
    if (ctx.signal?.aborted) onAbort();
    return () => ctx.signal?.removeEventListener('abort', onAbort);
  });

  return (
    <div class="nq-q nq-q-number-build">
      <TimerBar ms={ctx.timeLimitMs} running={!done} onTimeout={() => finish(true)} />
      <div id="nq-question-prompt" class="nq-q-prompt">
        <RubyLabel text={payload.prompt} grade={ctx.grade} as="p" />
        <QuestionHeaderPortal slot="speech">
          <button
            type="button"
            class="nq-btn nq-btn-speak"
            aria-label={t('question.speak')}
            onClick={() => ctx.speak(stripRuby(payload.prompt, 'kana'))}
          >
            <MenuIcon name="sound" size={24} />
          </button>
        </QuestionHeaderPortal>
      </div>

      <output
        class="nq-nb-value"
        aria-live="polite"
        aria-label={t('question.numberBuildCurrent', { n: current })}
      >
        {current}
      </output>

      {payload.mode === 'blocks' && (
        <div class="nq-nb-blocks">
          <div
            class="nq-nb-place-value"
            role="img"
            aria-label={t('question.numberBuildPlaceValue', placeValue)}
          >
            <div class="nq-nb-place-group">
              <span>{t('question.numberBuildTens')}</span>
              <div class="nq-nb-tens" aria-hidden="true">
                {Array.from({ length: placeValue.tens }, (_, ten) => (
                  <span class="nq-nb-ten" key={ten}>
                    {Array.from({ length: 10 }, (_, one) =>
                      appleImage ? <img key={one} src={appleImage} alt="" /> : <i key={one} />,
                    )}
                  </span>
                ))}
              </div>
            </div>
            <div class="nq-nb-place-group">
              <span>{t('question.numberBuildOnes')}</span>
              <div class="nq-nb-ones" aria-hidden="true">
                {Array.from({ length: placeValue.ones }, (_, one) =>
                  appleImage ? <img key={one} src={appleImage} alt="" /> : <i key={one} />,
                )}
              </div>
            </div>
          </div>
          <div class="nq-nb-block-controls">
            {payload.blocks.map((block) => (
              <div class="nq-nb-block-row" key={block}>
                <button
                  type="button"
                  class="nq-btn nq-nb-minus"
                  aria-label={t('question.numberBuildRemove', { n: block })}
                  aria-describedby="nq-question-prompt"
                  disabled={done || value - block < 0}
                  onClick={() => setValue(Math.max(0, value - block))}
                >
                  −
                </button>
                <button
                  type="button"
                  class={`nq-btn nq-nb-block nq-nb-block-${block}`}
                  aria-label={t('question.numberBuildAdd', { n: block })}
                  aria-describedby="nq-question-prompt"
                  disabled={done || value + block > payload.max}
                  onClick={() => setValue(value + block)}
                >
                  +{block}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {payload.mode === 'keypad' && (
        <div class="nq-nb-keypad">
          {['7', '8', '9', '4', '5', '6', '1', '2', '3', '0'].map((digit) => (
            <button
              key={digit}
              type="button"
              class="nq-btn"
              aria-describedby="nq-question-prompt"
              disabled={done}
              onClick={() => typeDigit(digit)}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            class="nq-btn nq-nb-clear"
            aria-describedby="nq-question-prompt"
            disabled={done}
            onClick={() => setDigits('')}
          >
            {t('question.numberBuildClear')}
          </button>
        </div>
      )}

      {payload.mode === 'numberline' && (
        <div class="nq-nb-numberline">
          <div class="nq-nb-ticks" aria-hidden="true">
            {ticks.map((tick) => (
              <span
                key={tick}
                class={tick === value ? 'nq-nb-tick nq-nb-tick-current' : 'nq-nb-tick'}
                data-value={tick}
                style={{ left: `${((tick - payload.min) / (payload.max - payload.min)) * 100}%` }}
              />
            ))}
          </div>
          <input
            aria-label={t('question.numberBuildNumberline')}
            aria-describedby="nq-question-prompt"
            type="range"
            min={payload.min}
            max={payload.max}
            step={payload.step}
            value={value}
            disabled={done}
            onInput={(event) => setValue(Number((event.target as HTMLInputElement).value))}
          />
          <div class="nq-nb-labels">
            <span>{payload.labels?.[0] ?? payload.min}</span>
            <span>{payload.labels?.[1] ?? payload.max}</span>
          </div>
        </div>
      )}

      <button
        type="button"
        class="nq-btn nq-nb-submit"
        aria-describedby="nq-question-prompt"
        disabled={done}
        onClick={() => finish(false)}
      >
        {t('question.numberBuildAnswer')}
      </button>
      {done && <Feedback kind={score >= 1 ? 'correct' : score > 0 ? 'partial' : 'wrong'} />}
    </div>
  );
}
