import { useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { useModalFocus } from '../useModalFocus';
import './cutscene.css';

export function StoryNamePrompt({
  onDecide,
  companion,
  illustration,
}: {
  onDecide: (name: string) => void;
  companion?: string;
  illustration?: string;
}) {
  const [name, setName] = useState('');
  const promptRef = useRef<HTMLElement>(null);
  const clean = name.trim();
  useModalFocus(promptRef, 'input', true, { preserveFocusedChild: true });
  return (
    <section
      ref={promptRef}
      data-hero-name={!companion || undefined}
      class={illustration ? 'nq-story-name nq-story-name-illustrated' : 'nq-story-name'}
      role="dialog"
      aria-modal="true"
      aria-label={displayText(t(companion ? 'field.aomoriRoute.nicknameTitle' : 'field.prologueNameTitle'))}
      tabIndex={-1}
    >
      {illustration && (
        <img
          class="nq-story-name-illustration"
          src={illustration}
          alt=""
          draggable={false}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
      <form
        class="nq-win nq-story-name-box"
        onKeyDown={(event) => {
          if (event.key !== 'z' && event.key !== 'Z') return;
          const button = event.target;
          if (!(button instanceof HTMLButtonElement) || button.disabled) return;
          event.preventDefault();
          if (!event.repeat) button.click();
        }}
        onSubmit={(event) => {
          event.preventDefault();
          if (clean) onDecide(clean);
        }}
      >
        <RubyLabel
          text={companion ? t('field.aomoriRoute.kanae') : t('field.prologueFairy')}
          class="nq-story-name-speaker"
        />
        <RubyLabel
          text={
            companion
              ? t('field.aomoriRoute.nicknamePrompt', { name: companion })
              : t('field.prologueAskName')
          }
          class="nq-story-name-question"
          as="p"
        />
        <input
          aria-label={t('newGame.name')}
          aria-describedby={!companion && !clean ? 'nq-story-name-required' : undefined}
          maxlength={companion ? 8 : 6}
          value={name}
          placeholder={companion ?? t('newGame.namePlaceholder')}
          onKeyDown={(event) => {
            // フィールドの移動キーを捕捉するPhaserより先に、文字入力とカーソル操作を確保する。
            if (/^(?:Key[WASD]|Arrow(?:Up|Down|Left|Right))$/.test(event.code)) event.stopPropagation();
          }}
          onInput={(event) => setName((event.target as HTMLInputElement).value)}
        />
        {!companion && !clean && (
          <p id="nq-story-name-required" class="nq-story-name-hint" role="status">
            {t('field.prologueNameRequired')}
          </p>
        )}
        <button
          type="submit"
          disabled={!clean}
          aria-describedby={!companion && !clean ? 'nq-story-name-required' : undefined}
        >
          {t('field.prologueNameDecide')}
        </button>
        {companion && (
          <button type="button" onClick={() => onDecide('')}>
            {t('field.aomoriRoute.skipNickname')}
          </button>
        )}
      </form>
    </section>
  );
}
