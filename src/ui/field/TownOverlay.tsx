/**
 * 町の人の しごとの画面（おみせ・かじや・けいじばん）。左に えらぶ リスト、右に くわしい せつめいと ボタン。
 * ロジックは持たない（中身は Overworld が GameState と content から作って渡す）。
 * 操作：↑↓ えらぶ / Z・Enter きめる（かう・つくる・うける）/ X・Esc とじる。
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BARBER_HAIR, HERO_HAIR, HERO_HAIR_STYLES, type HeroAppearance } from '../../rendering/characters';
import { HaruPreview } from '../HaruPreview';
import { t } from '../i18n';
import { MenuIcon } from '../MenuIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { useModalFocus } from '../useModalFocus';
import './field.css';

export interface TownRow {
  appearance?: HeroAppearance;
  key: string;
  /** 名前（RubyText） */
  name: string;
  /** どうぐの アイコン（data URL） */
  icon?: string;
  /** リストの 右はしの ひとこと（ねだん） */
  right?: string;
  /** 右の せつめいの 名前の下の ひとこと（無ければ right） */
  sub?: string;
  /** 名前の あとの 札（「たっせい！」など） */
  tag?: string;
  /** かえない・つくれない（うすく出す） */
  dim?: boolean;
  /** 右の せつめいに ならべる 行（RubyText） */
  lines: string[];
  statRows?: { label: string; value: string }[];
  blurb?: string;
  /** ボタン。null なら ボタンを出さない（おわった たのみごと など） */
  action: { label: string; ok: boolean } | null;
}

export interface TownOverlayProps {
  title: string;
  /** 施設の種類（role-shop など） */
  icon: string;
  gold: number;
  balanceLabel?: string;
  rows: TownRow[];
  /** リストが空のときの ひとこと */
  empty: string;
  message: string | null;
  focusKey?: string;
  keys?: string;
  purchase?: boolean;
  onAct: (key: string) => void;
  onClose: () => void;
}

const barberColumns = (part: string) => (part === 'hair' ? 6 : 4);

export function TownOverlay({
  title,
  icon,
  gold,
  balanceLabel,
  rows,
  empty,
  message,
  focusKey,
  keys,
  purchase,
  onAct,
  onClose,
}: TownOverlayProps) {
  const [cuts, setCuts] = useState<string[]>([]);
  const [selectedIndex, setSel] = useState(() =>
    Math.max(
      0,
      rows.findIndex((r) => (focusKey ? r.key === focusKey : icon === 'role-barber' && !!r.tag)),
    ),
  );
  const sel = Math.min(selectedIndex, Math.max(0, rows.length - 1));
  const row = rows[sel];
  const groups = useMemo(() => {
    const parts: Record<string, TownRow[]> = {};
    if (icon === 'role-barber') {
      for (const option of rows) {
        const part = option.key.split(':')[1] ?? option.key;
        (parts[part] ??= []).push(option);
      }
    }
    return Object.entries(parts);
  }, [icon, rows]);
  const choiceRows = useMemo(
    () =>
      groups.flatMap(([part, options]) => {
        const width = barberColumns(part);
        return Array.from({ length: Math.ceil(options.length / width) }, (_, i) =>
          options.slice(i * width, (i + 1) * width),
        );
      }),
    [groups],
  );
  const dialogRef = useRef<HTMLDivElement>(null);
  const selectedControl = icon === 'role-barber' ? '.nq-barber-choice.nq-focus' : '.nq-town-list .nq-focus';
  useModalFocus(dialogRef, selectedControl, true, { preserveFocusedChild: true });

  // 初期フォーカスは useModalFocus に任せ、先に選ばれた「とじる」を上書きしない。
  const previousRow = useRef(row?.key);
  useLayoutEffect(() => {
    if (previousRow.current === row?.key) return;
    previousRow.current = row?.key;
    dialogRef.current?.querySelector<HTMLElement>(row ? selectedControl : '.nq-back')?.focus();
  }, [row?.key, selectedControl]);

  const pick = (k: number, fromKeyboard = false) => {
    if (k === live.current.sel || !rows[k]) return;
    playSfx('move');
    live.current.sel = k;
    setSel(k);
    if (!fromKeyboard) return;
    if (icon === 'role-barber') {
      dialogRef.current
        ?.querySelector<HTMLButtonElement>(`.nq-barber-choice[data-row-index="${k}"]`)
        ?.focus();
    } else {
      dialogRef.current?.querySelectorAll<HTMLButtonElement>('.nq-town-list button')[k]?.focus();
    }
  };
  const act = () => {
    const selected = rows[live.current.sel];
    if (!selected?.action?.ok) {
      playSfx('miss');
      return;
    }
    onAct(selected.key);
  };

  const live = useRef({ pick, act, onClose, sel, n: rows.length });
  live.current = { pick, act, onClose, sel, n: rows.length };
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat && ['Enter', ' ', 'z', 'Z'].includes(e.key)) {
        e.preventDefault();
        return;
      }
      const inControl =
        e.target instanceof HTMLElement &&
        e.target.closest('button, input, select, textarea, [contenteditable="true"]');
      if (inControl && (e.key === 'Enter' || e.key === ' ')) return;
      if (inControl && dialogRef.current?.contains(inControl) && (e.key === 'z' || e.key === 'Z')) {
        if (inControl instanceof HTMLButtonElement) {
          inControl.click();
          e.preventDefault();
        }
        return;
      }
      const L = live.current;
      if (choiceRows.length && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const current = rows[L.sel]!;
        const y = choiceRows.findIndex((options) => options.includes(current));
        const line = choiceRows[y]!;
        const x = line.indexOf(current);
        const step = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1;
        const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown';
        const next = choiceRows[(y + step + choiceRows.length) % choiceRows.length]!;
        // Keep the horizontal position when moving between six swatches and four haircuts.
        const target = vertical
          ? next[Math.floor(((x + 0.5) * next.length) / line.length)]!
          : line[(x + step + line.length) % line.length]!;
        L.pick(rows.indexOf(target), true);
        e.preventDefault();
        return;
      }
      switch (e.key) {
        case 'ArrowUp':
        case 'ArrowLeft':
          if (L.n) L.pick((L.sel - 1 + L.n) % L.n, true);
          break;
        case 'ArrowDown':
        case 'ArrowRight':
          if (L.n) L.pick((L.sel + 1) % L.n, true);
          break;
        case 'Enter':
        case ' ':
        case 'z':
        case 'Z':
          if (icon !== 'role-barber') L.act();
          break;
        case 'Escape':
        case 'x':
        case 'X':
          L.onClose();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [icon, choiceRows, rows]);

  if (icon === 'role-barber') {
    return (
      <div
        ref={dialogRef}
        class="nq-wmap"
        role="dialog"
        aria-modal="true"
        aria-label={displayText(title)}
        onClick={onClose}
      >
        <div class="nq-win nq-barber" onClick={(e) => e.stopPropagation()}>
          <header class="nq-barber-head">
            <span class="nq-wmap-title">
              <MenuIcon name="barber" />
              <RubyLabel text={title} />
            </span>
            <span class="nq-town-gold">{balanceLabel ?? t('field.townGold', { n: gold })}</span>
            <span class="nq-barber-legend" id="nq-barber-exclusive">
              <MenuIcon name="star" size={20} />
              {t('field.barberExclusive')}
            </span>
            <button type="button" class="nq-back" onClick={onClose}>
              × {t('ui.close')}
            </button>
          </header>
          <div class="nq-barber-main">
            <div class="nq-barber-preview">
              {row?.appearance && <HaruPreview appearance={row.appearance} barber onCuts={setCuts} />}
              {row && <RubyLabel text={row.name} class="nq-barber-name" />}
              {row?.lines.map((line, index) => (
                <RubyLabel key={index} text={line} as="p" />
              ))}
            </div>
            <div class="nq-barber-controls">
              {groups.map(([part, options]) => {
                const label = options[0]!.sub ?? options[0]!.name.split('：')[0];
                const colors = part === 'hair' ? BARBER_HAIR : undefined;
                return (
                  <div key={part} class="nq-barber-group" role="group" aria-label={label}>
                    <span>{label}</span>
                    <div
                      class={`nq-barber-options ${colors ? '' : 'nq-barber-shapes'}`}
                      style={{ gridTemplateColumns: `repeat(${barberColumns(part)}, minmax(0, 1fr))` }}
                    >
                      {options.map((option, value) => {
                        const index = rows.indexOf(option);
                        const thumbnail = cuts[value];
                        const exclusive = value >= (colors ? HERO_HAIR.length : HERO_HAIR_STYLES);
                        return (
                          <button
                            key={option.key}
                            type="button"
                            class={`nq-barber-choice ${index === sel ? 'nq-focus' : ''}`}
                            style={colors ? { backgroundColor: colors[value] } : undefined}
                            data-row-index={index}
                            aria-label={displayText(option.name)}
                            aria-describedby={exclusive ? 'nq-barber-exclusive' : undefined}
                            aria-pressed={!!option.tag}
                            aria-current={index === sel ? 'true' : undefined}
                            onFocus={() => pick(index)}
                            onClick={() => pick(index)}
                          >
                            {!colors && (
                              <>
                                {thumbnail && <img class="nq-haru-cut" src={thumbnail} alt="" />}
                                <span class="nq-barber-shape-name">{option.name.split('：')[1]}</span>
                              </>
                            )}
                            {exclusive && (
                              <span class="nq-barber-star">
                                <MenuIcon name="star" size={16} />
                              </span>
                            )}
                            {option.tag && <span class="nq-barber-mark">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <footer class="nq-barber-foot">
            {message && <RubyLabel text={message} class="nq-party-msg" />}
            {keys && <RubyLabel class="nq-wmap-keys" text={keys} />}
            {row?.action && (
              <button
                type="button"
                class={`nq-opt nq-barber-apply ${row.action.ok ? 'nq-party-evolve-ok' : ''}`}
                disabled={!row.action.ok}
                onClick={act}
              >
                <RubyLabel text={row.action.label} />
              </button>
            )}
          </footer>
        </div>
      </div>
    );
  }

  const townIcon = icon === 'role-smith' ? 'equip' : icon === 'role-board' ? 'roadmap' : 'bag';
  return (
    <div
      ref={dialogRef}
      class="nq-wmap"
      role="dialog"
      aria-modal="true"
      aria-label={displayText(title)}
      onClick={onClose}
    >
      <div class="nq-win nq-wmap-box nq-town-window" onClick={(e) => e.stopPropagation()}>
        <div class="nq-wmap-left">
          <div class="nq-wmap-region">
            <span class="nq-wmap-title">
              <MenuIcon name={townIcon} />
              <RubyLabel text={title} />
            </span>
            <span class="nq-town-gold">{balanceLabel ?? t('field.townGold', { n: gold })}</span>
          </div>
          {rows.length ? (
            <ul class="nq-party-list nq-town-list">
              {rows.map((x, k) => (
                <li key={x.key}>
                  <button
                    type="button"
                    class={`nq-opt ${k === sel ? 'nq-focus' : ''} ${x.dim ? 'nq-town-dim' : ''}`}
                    aria-current={k === sel ? 'true' : undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse') pick(k);
                    }}
                    onClick={() => (k === live.current.sel ? act() : pick(k))}
                  >
                    <span class="nq-amap-cur">{k === sel && <MenuIcon name="chevron" size={20} />}</span>
                    {x.icon && <img class="nq-item-icon nq-town-icon" src={x.icon} alt="" />}
                    <RubyLabel text={x.name} class="nq-opt-name" />
                    {x.tag && <span class="nq-party-tag nq-party-tag-evo">{x.tag}</span>}
                    {x.right && <span class="nq-town-right">{x.right}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <RubyLabel text={empty} class="nq-town-empty" as="p" />
          )}
        </div>

        <div class="nq-wmap-right">
          <div class="nq-wmap-head">
            {message ? <RubyLabel text={message} class="nq-party-msg" /> : <span />}
            <button type="button" class="nq-back" onClick={onClose}>
              × {t('ui.close')}
            </button>
          </div>
          {row && (
            <div class="nq-wmap-info nq-party-info">
              <div class="nq-party-head">
                {row.icon && (
                  <div class="nq-party-art nq-town-art">
                    <img src={row.icon} alt="" />
                  </div>
                )}
                <div class="nq-party-who">
                  <RubyLabel text={row.name} class="nq-party-name" />
                  {!purchase && (row.sub ?? row.right) && (
                    <span class="nq-party-sub">{row.sub ?? row.right}</span>
                  )}
                </div>
              </div>
              {!!row.statRows?.length && (
                <dl class="nq-town-stats">
                  {row.statRows.map(({ label, value }) => (
                    <div key={label}>
                      <RubyLabel as="dt" text={label} />
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <ul class="nq-town-lines">
                {row.lines.map((l, i) => (
                  <li key={i}>
                    <RubyLabel text={l} />
                  </li>
                ))}
              </ul>
              {row.blurb && <RubyLabel text={row.blurb} class="nq-party-blurb" as="p" />}
            </div>
          )}
          {row?.action && (
            <div class="nq-wmap-foot nq-party-foot">
              <button
                type="button"
                class={`nq-opt nq-wmap-go ${purchase ? 'nq-town-buy' : ''} ${row.action.ok ? 'nq-party-evolve-ok' : ''}`}
                disabled={!row.action.ok}
                onClick={act}
              >
                <MenuIcon name={townIcon} size={22} />
                <RubyLabel text={row.action.label} />
              </button>
            </div>
          )}
          {keys && <RubyLabel class="nq-wmap-keys" text={keys} />}
        </div>
      </div>
    </div>
  );
}
