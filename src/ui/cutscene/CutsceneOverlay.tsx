import { HaruPreview } from '../HaruPreview';
import type { HeroAppearance } from '../../rendering/characters';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { DialogueLine } from '../dialogue';
import { t } from '../i18n';
import { MichiruPortrait } from '../MichiruPortrait';
import { RubyLabel } from '../RubyLabel';
import { TypedText, useTypewriter } from '../typewriter';
import { useModalFocus } from '../useModalFocus';
import { cutsceneAutoWaitMs } from './timing';
import './cutscene.css';

export type CutsceneKind = 'opening' | 'chapter' | 'arrival';

export interface CutsceneOverlayProps {
  lines: DialogueLine[];
  illustrations?: readonly string[];
  kind: CutsceneKind;
  completionLabel?: string;
  heroName: string;
  fairyName: string;
  appearance: HeroAppearance;
  onComplete: () => void;
}

export function CutsceneOverlay({
  lines,
  illustrations,
  kind,
  completionLabel,
  heroName,
  fairyName,
  appearance,
  onComplete,
}: CutsceneOverlayProps) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [failedIllustration, setFailedIllustration] = useState<string>();
  const cutsceneRef = useRef<HTMLElement>(null);
  const beginRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(false);
  const line = lines[Math.min(index, lines.length - 1)];
  const lineText = line?.text ?? '';
  const illustration = line?.illustration ?? illustrations?.[index];
  const tw = useTypewriter(line ? index : null, lineText);
  const isLast = index >= lines.length - 1;
  const showBegin = !!completionLabel && isLast && tw.done;
  const fairyActive = line?.speaker === fairyName;
  const heroActive = line?.speaker === heroName;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete();
  };
  const advance = () => {
    if (!tw.done) {
      tw.complete();
      return;
    }
    if (isLast) finish();
    else setIndex(index + 1);
  };

  const live = useRef({ advance, finish, index, auto });
  live.current = { advance, finish, index, auto };

  useEffect(() => {
    if (!auto || !tw.done || showBegin) return;
    let timer: number | undefined;
    const syncAutoAdvance = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === 'visible') {
        timer = window.setTimeout(() => {
          const current = live.current;
          if (document.visibilityState === 'visible' && current.auto && current.index === index) {
            current.advance();
          }
        }, cutsceneAutoWaitMs(lineText));
      }
    };
    document.addEventListener('visibilitychange', syncAutoAdvance);
    syncAutoAdvance();
    return () => {
      document.removeEventListener('visibilitychange', syncAutoAdvance);
      window.clearTimeout(timer);
    };
  }, [auto, index, lineText, showBegin, tw.done]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isNativeConfirm = event.key === 'Enter' || event.key === ' ';
      const isConfirm = isNativeConfirm || event.key.toLowerCase() === 'z';
      if (isConfirm && event.repeat) {
        event.preventDefault();
        return;
      }
      const isNativeControl =
        event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea');
      if (isNativeControl && isNativeConfirm) return;
      if (isConfirm) {
        const button = event.target instanceof Element ? event.target.closest('button') : null;
        if (button && cutsceneRef.current?.contains(button)) button.click();
        else live.current.advance();
        event.preventDefault();
      }
      if (event.key === 'Escape') {
        live.current.finish();
        event.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useModalFocus(cutsceneRef, ':scope');
  useLayoutEffect(() => {
    if (!showBegin) return;
    const active = document.activeElement;
    if (active === cutsceneRef.current || active === document.body) beginRef.current?.focus();
  }, [showBegin]);

  if (!line) return null;
  const phase = Math.min(5, Math.floor((index / Math.max(1, lines.length - 1)) * 6));
  return (
    <section
      ref={cutsceneRef}
      class={`nq-cutscene nq-cutscene-${kind} nq-cutscene-phase-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label={t('cutscene.sceneLabel')}
      aria-describedby="nq-cutscene-dialogue"
      tabIndex={-1}
      data-cutscene-kind={kind}
      data-scene-index={index}
    >
      {illustration && illustration !== failedIllustration ? (
        <img
          key={illustration}
          class="nq-cutscene-illustration"
          src={illustration}
          onError={() => setFailedIllustration(illustration)}
          alt=""
          draggable={false}
        />
      ) : (
        <div class="nq-cutscene-sky" aria-hidden="true">
          <i class="nq-cutscene-moon" />
          <i class="nq-cutscene-island nq-cutscene-island-a" />
          <i class="nq-cutscene-island nq-cutscene-island-b" />
          <i class="nq-cutscene-island nq-cutscene-island-c" />
          <span class="nq-cutscene-shards">✦ ◇ ✧ □ ✦ △</span>
          <span class={`nq-cutscene-character nq-cutscene-hero ${heroActive ? 'is-speaking' : ''}`}>
            <span class="nq-cutscene-character-light" />
            <HaruPreview appearance={appearance} />
          </span>
          <span class={`nq-cutscene-character nq-cutscene-fairy ${fairyActive ? 'is-speaking' : ''}`}>
            <span class="nq-cutscene-character-light" />
            <MichiruPortrait className="nq-cutscene-fairy-model" />
          </span>
          <span class="nq-cutscene-ground" />
          <span class="nq-cutscene-vignette" />
        </div>
      )}

      <div class="nq-cutscene-topbar">
        <span
          class="nq-cutscene-progress"
          role="progressbar"
          aria-label={t('cutscene.progress', { now: index + 1, total: lines.length })}
          aria-valuemin={1}
          aria-valuemax={lines.length}
          aria-valuenow={index + 1}
        >
          {Array.from({ length: lines.length }, (_, i) => (
            <i key={i} class={i <= index ? 'is-on' : ''} />
          ))}
        </span>
        <button type="button" aria-pressed={auto} onClick={() => setAuto((value) => !value)}>
          {t(auto ? 'cutscene.autoOn' : 'cutscene.autoOff')}
        </button>
        {!showBegin && (
          <button type="button" onClick={finish}>
            {t('cutscene.skip')}
          </button>
        )}
      </div>

      {!showBegin && (
        <button
          type="button"
          class="nq-cutscene-advance"
          aria-label={t('cutscene.advance')}
          onClick={advance}
        />
      )}
      <div
        id="nq-cutscene-dialogue"
        class={`nq-cutscene-dialogue ${!line.speaker ? 'is-narration' : ''} ${fairyActive && illustration && illustration !== failedIllustration ? 'has-speaker-portrait' : ''}`}
      >
        {fairyActive && illustration && illustration !== failedIllustration && (
          <MichiruPortrait className="nq-cutscene-speaking-portrait" />
        )}
        {line.speaker && (
          <div class="nq-cutscene-name">
            <RubyLabel text={line.speaker} />
          </div>
        )}
        <p aria-live={tw.done ? 'polite' : 'off'}>
          <TypedText segments={tw.segments} n={tw.n} />
        </p>
        {showBegin ? (
          <button ref={beginRef} class="nq-cutscene-begin" type="button" onClick={finish}>
            {completionLabel}
          </button>
        ) : (
          tw.done && (
            <span class="nq-cutscene-next" aria-hidden="true">
              ▼
            </span>
          )
        )}
      </div>
    </section>
  );
}
