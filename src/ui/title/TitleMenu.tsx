/**
 * タイトル画面のメニュー。選択中の項目は文字色と下線で示す。
 * 操作：↑↓ で選ぶ / Z・Enter・Space で決定。えらべない項目は理由を下に出す。
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import './title.css';

const googleIcon = `${import.meta.env.BASE_URL}google-account-square.png`;

export interface TitleMenuItem {
  label: string;
  disabled?: boolean;
}

export interface TitleMenuProps {
  items: TitleMenuItem[];
  googleLabel: string;
  googleDisabled: boolean;
  onGoogle?: () => void;
  /** えらべない項目を選んだときに出す一言 */
  disabledNote: string | null;
  credit: string;
  onSelect: (index: number) => void;
}

export function TitleMenu({
  items,
  disabledNote,
  credit,
  onSelect,
  googleLabel,
  googleDisabled,
  onGoogle,
}: TitleMenuProps) {
  const [cursor, setCursor] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const hasDisabledItem = items.some((item) => item.disabled);

  const choose = (i: number) => {
    if (chosen !== null) return;
    const it = items[i];
    if (!it) return;
    if (it.disabled) {
      playSfx('miss');
      if (disabledNote) setNote(disabledNote);
      return;
    }
    playSfx('select');
    setChosen(i);
    onSelect(i);
  };

  // セーブ確認の完了後に「つづきから」が無効へ切り替わっても、カーソルを
  // 無効な項目に残さない。キーボード操作でも選択できない状態を保つ。
  useEffect(() => {
    if (!items[cursor]?.disabled) return;
    const firstEnabled = items.findIndex((item) => !item.disabled);
    if (firstEnabled >= 0) setCursor(firstEnabled);
  }, [cursor, items]);

  const live = useRef({ cursor, choose, items });
  live.current = { cursor, choose, items };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('.nq-title-google')) return;
      const { choose, items } = live.current;
      const focused = buttons.current.findIndex((button) => button === e.target);
      const cursor = focused >= 0 ? focused : live.current.cursor;
      const k = e.key;
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        const direction = k === 'ArrowUp' ? -1 : 1;
        let next = cursor + direction;
        while (next >= 0 && next < items.length && items[next]?.disabled) next += direction;
        if (next < 0 || next >= items.length) next = cursor;
        if (next !== cursor) {
          playSfx('move');
          setCursor(next);
        }
      } else if (k === 'Enter' || k === ' ' || k === 'z' || k === 'Z') choose(cursor);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const focusCursor = () => {
      if (!document.activeElement?.matches('.nq-title-google'))
        buttons.current[cursor]?.focus({ preventScroll: true });
    };
    focusCursor();
    // 初回ロードではフォント確定時に canvas の初期化と競合することがあるため、
    // レイアウト確定後にも現在項目へ戻す。
    let active = true;
    void document.fonts.ready.then(() => active && focusCursor());
    const timer = window.setTimeout(focusCursor, 1000);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [cursor]);

  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 2200);
    return () => clearTimeout(id);
  }, [note]);

  return (
    <div class="nq-title">
      <div class="nq-win nq-title-menu" role="menu" aria-label="メインメニュー">
        {items.map((it, i) => (
          <button
            key={it.label}
            ref={(button) => {
              buttons.current[i] = button;
            }}
            type="button"
            role="menuitem"
            disabled={it.disabled}
            aria-disabled={it.disabled}
            aria-describedby={it.disabled && disabledNote ? 'nq-title-disabled-note' : undefined}
            class={`nq-title-opt ${cursor === i ? 'nq-focus' : ''} ${it.disabled ? 'nq-off' : ''} ${chosen === i ? 'nq-chosen' : ''}`}
            onFocus={() => setCursor(i)}
            onPointerEnter={() => !it.disabled && cursor !== i && setCursor(i)}
            onClick={() => {
              if (it.disabled) return;
              setCursor(i);
              choose(i);
            }}
          >
            <RubyLabel text={it.label} />
          </button>
        ))}
        {hasDisabledItem && disabledNote ? (
          <p id="nq-title-disabled-note" class="nq-title-disabled-note">
            <RubyLabel text={disabledNote} />
          </p>
        ) : null}
      </div>
      <p class="nq-title-hint nq-title-note" aria-live="polite" hidden={!note}>
        {note && <RubyLabel text={note} />}
      </p>
      {onGoogle && (
        <button
          type="button"
          class="nq-title-google"
          aria-label={displayText(googleLabel)}
          aria-haspopup="dialog"
          title={displayText(googleLabel)}
          disabled={googleDisabled}
          onClick={() => {
            playSfx('select');
            onGoogle();
          }}
        >
          <img src={googleIcon} alt="" width="64" height="64" />
        </button>
      )}
      <p class="nq-title-credit" aria-label={displayText(credit)}>
        <RubyLabel text={credit} />
      </p>
    </div>
  );
}
