/**
 * フィールドの会話ウィンドウ。本文を1文字ずつ表示し、選択中の行を金色と矢印で示す。
 * 操作：タップ / Z・Enter・Space で次へ（打ち途中なら全部出す）。choices があると最後の行で選ぶ（矢印・X でいいえ）。
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from './i18n';
import { createSpeaker } from './overlay';
import type { HeroAppearance } from '../rendering/characters';
import { StoryStage } from './cutscene/StoryStage';
import { MichiruPortrait } from './MichiruPortrait';
import { MenuIcon } from './MenuIcon';
import { RubyLabel } from './RubyLabel';
import { stripRuby } from './ruby';
import { playSfx } from './sfx';
import { TypedText, useTypewriter } from './typewriter';
import { useModalFocus } from './useModalFocus';

export interface DialogueLine {
  speaker?: string;
  shot?: string;
  text: string;
}

export interface DialogueProps {
  lines: DialogueLine[];
  appearance?: HeroAppearance;
  heroName?: string;
  /** 最後の行で出す選択肢（例：はい／いいえ）。onComplete に選んだ番号が返る */
  choices?: string[];
  /** 選択肢なしで読み終えたら -1 */
  onComplete: (choice: number) => void;
}

const speak = createSpeaker();

export function DialogueOverlay({ lines, choices, onComplete, appearance, heroName }: DialogueProps) {
  const [index, setIndex] = useState(0);
  const [cursor, setCursor] = useState(0);
  const activeChoice = useRef(0);
  const selectChoice = (choice: number) => {
    activeChoice.current = choice;
    setCursor(choice);
  };
  const line = lines[Math.min(index, lines.length - 1)];
  const tw = useTypewriter(line ? index : null, line?.text ?? '');
  const last = index >= lines.length - 1;
  const asking = last && !!choices?.length && tw.done;
  const doneRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(dialogRef, ':scope', true, { preserveFocusedChild: true });

  const focusChoice = () => {
    const button = dialogRef.current?.querySelector<HTMLButtonElement>('[data-dialogue-choice].nq-focus');
    button?.focus({ preventScroll: true });
    button?.scrollIntoView?.({ block: 'nearest' });
  };

  // はい／いいえの仮想カーソルを実ボタンのフォーカスにも反映する。
  useEffect(() => {
    if (asking) focusChoice();
  }, [asking, cursor]);

  const finish = (c: number) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete(c);
  };
  const advance = () => {
    if (!tw.done) {
      tw.complete();
      return;
    }
    if (asking) {
      focusChoice();
      return;
    }
    if (!last) setIndex(index + 1);
    else finish(-1);
  };
  const pick = (i: number) => {
    playSfx('select');
    finish(i);
  };

  const live = useRef({ advance, pick, asking });
  live.current = { advance, pick, asking };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = live.current;
      const k = e.key;
      const ok = k === 'Enter' || k === ' ' || k === 'z' || k === 'Z';
      const back = k === 'Escape' || k === 'x' || k === 'X';
      if ((ok || back) && e.repeat) {
        e.preventDefault();
        return;
      }
      if ((k === 'z' || k === 'Z') && e.target instanceof HTMLElement) {
        const button = e.target.closest<HTMLButtonElement>('button.nq-dlg-speak');
        if (button && dialogRef.current?.contains(button)) {
          e.preventDefault();
          button.click();
          return;
        }
      }
      if (
        (k === 'Enter' || k === ' ') &&
        e.target instanceof HTMLElement &&
        e.target.closest('button, input, select, textarea, [contenteditable="true"]') &&
        !(r.asking && e.target.closest('[data-dialogue-choice]'))
      )
        return;
      if (r.asking && choices?.length) {
        if (k === 'ArrowUp' || k === 'ArrowLeft') {
          playSfx('move');
          selectChoice(Math.max(0, activeChoice.current - 1));
        } else if (k === 'ArrowDown' || k === 'ArrowRight') {
          playSfx('move');
          selectChoice(Math.min(choices.length - 1, activeChoice.current + 1));
        } else if (ok) r.pick(activeChoice.current);
        else if (back) r.pick(choices.length - 1);
        else return;
      } else if (ok || back) r.advance();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices]);

  if (!line) return null;
  // The field adds the boss's last words and rewards around the chapter script.
  const shot = line.shot ?? lines.find((l) => l.shot?.startsWith('journey/'))?.shot;
  return (
    <div
      ref={dialogRef}
      class="nq-dlg"
      role="dialog"
      aria-modal="true"
      aria-label={t('ui.dialogue')}
      tabindex={-1}
      onClick={advance}
    >
      {shot && (
        <div class="nq-dlg-art">
          <StoryStage
            className="nq-dlg-stage"
            appearance={appearance}
            shot={shot}
            cue={
              line.speaker === t('field.prologueFairy')
                ? 'fairy'
                : line.speaker === t('field.storyHaru')
                  ? 'shiori'
                  : line.speaker && line.speaker === heroName
                    ? 'hero'
                    : 'both'
            }
          />
        </div>
      )}
      {!shot && line.speaker === t('field.prologueFairy') && (
        <MichiruPortrait className="nq-dlg-speaking-portrait" />
      )}
      {asking && choices && (
        <div
          class="nq-win nq-dlg-choices"
          role="menu"
          aria-label={t('ui.dialogueChoices')}
          onClick={(e) => e.stopPropagation()}
        >
          {choices.map((c, i) => (
            <button
              key={c}
              type="button"
              data-dialogue-choice
              role="menuitem"
              class={`nq-dlg-choice ${cursor === i ? 'nq-focus' : ''}`}
              aria-current={cursor === i ? 'true' : undefined}
              onPointerEnter={() => selectChoice(i)}
              onFocus={() => selectChoice(i)}
              onClick={() => pick(i)}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <div class="nq-win nq-dlg-box">
        {line.speaker && (
          <div class="nq-win nq-dlg-name">
            <RubyLabel text={line.speaker} />
          </div>
        )}
        <p key={index} class="nq-dlg-text" aria-live={tw.done ? 'polite' : 'off'}>
          {!line.speaker && (
            <span class="nq-dlg-star" aria-hidden="true">
              ＊
            </span>
          )}
          <TypedText segments={tw.segments} n={tw.n} />
        </p>
        <button
          type="button"
          class="nq-dlg-speak"
          aria-label={t('ui.speak')}
          onClick={(e) => {
            e.stopPropagation();
            speak(stripRuby(line.text, 'kana'));
          }}
        >
          <MenuIcon name="sound" />
        </button>
        {tw.done && !asking && <span class="nq-dlg-next" aria-hidden="true" />}
      </div>
    </div>
  );
}
