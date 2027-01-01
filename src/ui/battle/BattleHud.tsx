import { MonsterThumbnail } from '../orchardBattle/MonsterThumbnail';
/** 3D戦闘の操作・状態表示。HPとレベルはモデルに追従するプレートが受け持つ。 */
import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { SubjectChip } from '../chips';
import { t } from '../i18n';
import { MenuIcon } from '../MenuIcon';
import { GameIcon } from '../GameIcon';
import { QuestionFrame } from '../QuestionFrame';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { TypedText, useTypewriter } from '../typewriter';
import { useHud, type BannerView, type HudState, type HudStore, type PopupView } from './store';
import { BattleResultPanel } from './BattleResultPanel';
import { AllyRow, ComboBadge, EnemyWindow, SwapHp } from './BattleStatus';
import { pickBattleHudOption, useBattleHudInput } from './useBattleHudInput';
import { ChargeControl } from './ChargeControl';
import { OrchardCommandIcon } from './OrchardHud';
import { SkillList } from './SkillList';
import './battle.css';
import './orchard.css';

/** auto メッセージを読み終えてから次へ進むまで */
const AUTO_ADVANCE_MS = 1100;

// ───────────────────────── メニュー ─────────────────────────

function Cursor({ on }: { on: boolean }) {
  return <span class="nq-cur">{on && <MenuIcon name="chevron" size={20} />}</span>;
}

function backToCommands(store: HudStore): void {
  playSfx('back');
  store.dispatch({ t: 'back' });
}

/** 左下のコマンド。選択位置はボタンの背景色とフォーカスで示す。 */
function CommandWindow({ s, store }: { s: HudState; store: HudStore }) {
  return (
    <div class="nq-cmdwin" role="menu" aria-label={t('battle.commandMenu')}>
      {s.commands.map((c, i) => {
        const focused = s.cursor === i;
        return (
          <button
            key={c.kind}
            type="button"
            role="menuitem"
            class={`nq-cmd ${focused ? 'nq-focus' : ''} ${c.glow ? 'nq-cmd-glow' : ''}`}
            aria-current={focused ? 'true' : undefined}
            aria-disabled={c.disabled}
            data-cmd={c.kind}
            onFocus={() => s.cursor !== i && store.set({ cursor: i })}
            onPointerMove={() => s.cursor !== i && store.set({ cursor: i })}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              pickBattleHudOption({
                key: c.kind,
                disabled: c.disabled,
                action: () => store.dispatch({ t: 'command', kind: c.kind }),
                onDisabled:
                  c.kind === 'item' || c.kind === 'swap'
                    ? () => store.dispatch({ t: 'command', kind: c.kind })
                    : undefined,
              });
            }}
          >
            <OrchardCommandIcon kind={c.kind} />
            <RubyLabel text={t(`cmd.${c.kind}`)} class={`nq-cmd-name ${c.disabled ? 'nq-off' : ''}`} />
          </button>
        );
      })}
    </div>
  );
}

function MenuHead({
  icon,
  title,
  store,
  extra,
}: {
  icon: 'bag' | 'party';
  title: string;
  store: HudStore;
  extra?: JSX.Element;
}) {
  return (
    <div class="nq-menu-head">
      <span class="nq-menu-title">
        <MenuIcon name={icon} size={24} />
        <RubyLabel text={title} />
      </span>
      {extra}
      <button type="button" class="nq-back" data-battle-menu-back onClick={() => backToCommands(store)}>
        × {t('ui.back')}
      </button>
    </div>
  );
}

function ItemList({ s, store }: { s: HudState; store: HudStore }) {
  const focus = s.items[s.cursor];
  return (
    <div class="nq-win nq-menu nq-menu-items">
      <MenuHead icon="bag" title={t('cmd.item')} store={store} />
      <div class="nq-menu-layout">
        {s.items.length === 0 ? (
          <p class="nq-menu-empty">{t('battle.noItems')}</p>
        ) : (
          <div class="nq-menu-grid" role="group" aria-label={t('cmd.item')}>
            {s.items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                class={`nq-opt ${s.cursor === i ? 'nq-focus' : ''}`}
                aria-current={s.cursor === i ? 'true' : undefined}
                aria-disabled={it.disabled || it.count <= 0}
                data-item={it.id}
                onFocus={() => s.cursor !== i && store.set({ cursor: i })}
                onPointerMove={() => s.cursor !== i && store.set({ cursor: i })}
                onClick={() =>
                  pickBattleHudOption({
                    key: it.id,
                    disabled: it.disabled || it.count <= 0,
                    action: () => store.dispatch({ t: 'item', id: it.id }),
                  })
                }
              >
                <Cursor on={s.cursor === i} />
                <img class="nq-item-icon" src={it.icon} alt="" />
                <RubyLabel text={it.name} class="nq-opt-name" />
                <span class="nq-opt-side">{t('battle.itemCount', { n: it.count })}</span>
              </button>
            ))}
          </div>
        )}
        {focus && (
          <div
            class="nq-menu-foot nq-menu-foot-item"
            tabIndex={0}
            onKeyDown={(event) => {
              // 説明を読むキーで道具を使わない。戻る操作だけメニューへ渡す。
              if (!['Escape', 'x', 'X', 'Backspace'].includes(event.key)) event.stopPropagation();
            }}
          >
            <RubyLabel text={focus.reason ?? focus.blurb} />
          </div>
        )}
      </div>
    </div>
  );
}

function SwapList({ s, store }: { s: HudState; store: HudStore }) {
  return (
    <div class="nq-win nq-menu nq-menu-swap">
      <MenuHead icon="party" title={t('cmd.swap')} store={store} />
      {s.swaps.length === 0 ? (
        <p class="nq-menu-empty">{t('battle.noPartner')}</p>
      ) : (
        <div class="nq-menu-grid" role="group" aria-label={t('cmd.swap')}>
          {s.swaps.map((w, i) => (
            <button
              key={w.index}
              type="button"
              class={`nq-opt ${s.cursor === i ? 'nq-focus' : ''} ${w.disabled ? 'nq-opt-off' : ''}`}
              aria-current={s.cursor === i ? 'true' : undefined}
              aria-disabled={w.disabled}
              onFocus={() => s.cursor !== i && store.set({ cursor: i })}
              onPointerMove={() => s.cursor !== i && store.set({ cursor: i })}
              onClick={() =>
                pickBattleHudOption({
                  key: String(w.index),
                  disabled: w.disabled,
                  action: () => store.dispatch({ t: 'swap', index: w.index }),
                })
              }
            >
              <Cursor on={s.cursor === i} />
              <GameIcon name={`el-${w.element}`} scale={2} />
              <RubyLabel text={w.name} class="nq-opt-name" />
              <span class="nq-opt-side nq-opt-swap">
                {w.passive && <GameIcon name={`subj-${w.passive}`} scale={2} />}
                <span>
                  {t('battle.lv')}
                  {w.level}
                </span>
                <SwapHp value={w.hp} max={w.maxHp} label={`${displayText(w.name)} ${t('battle.hp')}`} />
                {w.active ? (
                  <span class="nq-opt-reason">{t('battle.active')}</span>
                ) : w.hp <= 0 ? (
                  <span class="nq-opt-reason">{t('battle.fainted')}</span>
                ) : null}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ───────────────────────── 演出（わざの名前・できばえ・数字） ─────────────────────────

function Banner({ b }: { b: BannerView }) {
  if (b.kind === 'dex' && b.dex)
    return (
      <div class="nq-dex-celebration" role="status" aria-live="polite">
        <div class="nq-win nq-dex-celebration-card">
          <div class="nq-dex-celebration-heading">
            <RubyLabel text={b.sub ?? ''} />
          </div>
          <div class="nq-dex-book" aria-label={displayText(t('battle.dexCollection'))}>
            {b.dex.slots.map((slot) => (
              <div
                class={`nq-dex-slot ${slot.known ? 'is-known' : ''} ${slot.target ? 'is-new' : ''}`}
                key={slot.number}
              >
                <span class="nq-dex-slot-number">{String(slot.number).padStart(3, '0')}</span>
                {(!slot.known || slot.target) && <span class="nq-dex-slot-unknown">?</span>}
                {(slot.known || slot.target) && <MonsterThumbnail id={slot.id} />}
                {slot.target && <span class="nq-dex-slot-new">{t('battle.dexNew')}</span>}
              </div>
            ))}
          </div>
          <div class="nq-dex-celebration-footer">
            <RubyLabel text={b.text} class="nq-dex-celebration-name" />
            <span
              class="nq-dex-count"
              aria-label={displayText(t('battle.dexCount', { n: b.dex.after, total: b.dex.total }))}
            >
              <span class="nq-dex-count-value" aria-hidden="true">
                <span class="nq-dex-count-before">{b.dex.before}</span>
                <span class="nq-dex-count-after">{b.dex.after}</span>
              </span>
              <span aria-hidden="true"> / {b.dex.total}</span>
            </span>
          </div>
        </div>
      </div>
    );
  if (b.kind === 'skill')
    return (
      <div key={b.id} class="nq-banner">
        <div class="nq-win nq-banner-box">
          {b.subject && <SubjectChip subject={b.subject} />}
          <RubyLabel text={b.text} class="nq-banner-name" />
        </div>
        {b.sub && (
          <div class="nq-banner-sub">
            <RubyLabel text={b.sub} />
          </div>
        )}
      </div>
    );
  return (
    <div
      key={b.id}
      class={`nq-banner nq-band nq-band-${b.kind}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div class="nq-band-text">
        {b.kind === 'perfect' && <MenuIcon name="star" size={24} />}
        <RubyLabel text={b.text} />
        {b.kind === 'perfect' && <MenuIcon name="star" size={24} />}
      </div>
      {b.sub && (
        <div class="nq-banner-sub">
          <RubyLabel text={b.sub} />
        </div>
      )}
    </div>
  );
}

function Popup({ p }: { p: PopupView }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const number = ref.current;
    const stage = number?.parentElement;
    const root = stage?.closest('.nq-battle-root');
    if (!number || !stage || !root || !stage.offsetWidth) return;
    const frame = stage.getBoundingClientRect();
    const scale = frame.width / stage.offsetWidth;
    if (!scale) return;
    const occupied = [
      ...root.querySelectorAll(
        '.nq-party, .nq-foe, .nq-combo, .orchard-toggle, .orchard-plates .status, .nq-cmdwin, .nq-box, .nq-charge-dock',
      ),
    ]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.height);
    // 登場時だけ、浮かぶ範囲を含めて調べる。頭上が狭ければHPの横、次にその下を使う。
    const half = number.offsetWidth * 0.54 + 5;
    const height = number.offsetHeight;
    const side = p.x < stage.offsetWidth / 2 ? -1 : 1;
    const offsets = [
      [0, 0],
      [side, 60],
      [-side, 60],
      [side, 72 + height * 1.3],
      [0, 72 + height * 1.3],
    ] as const;
    for (const [direction, down] of offsets) {
      const x = Math.max(half, Math.min(stage.offsetWidth - half, p.x + direction * (96 + half)));
      const y = p.y + down;
      const left = frame.left + (x - half) * scale;
      const right = frame.left + (x + half) * scale;
      const top = frame.top + (y - height * 1.3) * scale;
      const bottom = frame.top + (y + height * 0.62) * scale;
      if (top < frame.top || bottom > frame.bottom) continue;
      if (occupied.some((r) => right > r.left && left < r.right && top < r.bottom && bottom > r.top))
        continue;
      number.style.left = `${x}px`;
      number.style.top = `${y}px`;
      break;
    }
  }, [p.x, p.y, p.text]);
  return (
    <div
      ref={ref}
      class={`nq-pop nq-pop-${p.kind}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      style={{ left: `${p.x}px`, top: `${p.y}px` }}
    >
      {p.text}
    </div>
  );
}

// ───────────────────────── ルート ─────────────────────────

export function BattleHud({ store }: { store: HudStore }) {
  const s = useHud(store);
  const battleRef = useRef<HTMLDivElement>(null);
  const tw = useTypewriter(s.message ? s.message.id : null, s.message?.text ?? '');
  const menuOpen = s.menu !== 'none';
  const waits = (m: HudState['message']) => !!m && m.mode !== 'prompt' && m.mode !== 'log';

  const advance = () => {
    const m = store.get().message;
    if (!m) return;
    if (!tw.done) {
      tw.complete();
      return;
    }
    if (waits(m)) store.dispatch({ t: 'advance', messageId: m.id });
  };

  // 読み終えた auto メッセージは少し待って自動で次へ
  useEffect(() => {
    const m = s.message;
    if (!m || !tw.done || m.mode !== 'auto') return;
    let timer: number | undefined;
    const syncAutoAdvance = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;
      timer = window.setTimeout(() => {
        const current = store.get().message;
        if (document.visibilityState === 'visible' && current?.id === m.id && current.mode === 'auto') {
          store.dispatch({ t: 'advance', messageId: m.id });
        }
      }, AUTO_ADVANCE_MS);
    };
    document.addEventListener('visibilitychange', syncAutoAdvance);
    syncAutoAdvance();
    return () => {
      document.removeEventListener('visibilitychange', syncAutoAdvance);
      window.clearTimeout(timer);
    };
  }, [store, tw.done, s.message?.id, s.message?.mode]);

  useBattleHudInput(store, advance);

  // 見た目のカーソルだけでなく実フォーカスも同期し、矢印操作中の選択位置を
  // キーボード利用者と読み上げソフトへ確実に伝える。
  useLayoutEffect(() => {
    if (s.menu === 'none' || s.question || s.result) return;
    battleRef.current?.querySelector<HTMLElement>('button.nq-focus')?.focus();
  }, [s.cursor, s.menu, s.chargeSkills, s.skillDetails, s.question, s.result]);

  const onStageClick = (e: JSX.TargetedMouseEvent<HTMLDivElement>) => {
    if (
      e.target instanceof Element &&
      e.target.closest('button, input, select, textarea, a, [role="button"]')
    )
      return;
    if (!menuOpen && !s.result && !s.question) advance();
  };

  const visibleMessage = menuOpen || s.question || s.result ? null : s.message;
  const hasAllyEffects = s.allies.some((a) => a.effects.length > 0);

  return (
    <div
      ref={battleRef}
      class={`nq-battle${visibleMessage ? ' nq-battle-message-active' : ''}`}
      onClick={onStageClick}
    >
      {visibleMessage && (
        <div class="nq-win nq-box">
          <p class="nq-box-text">
            <TypedText segments={tw.segments} n={tw.n} />
          </p>
          {tw.done && waits(visibleMessage) && (
            <span class="nq-box-next" aria-label={t('battle.tapToAdvance')}>
              <MenuIcon name="chevron" size={18} />
            </span>
          )}
        </div>
      )}

      {s.combo.count >= 2 && !s.result && <ComboBadge c={s.combo} />}

      {s.popups.map((p) => (
        <Popup key={p.id} p={p} />
      ))}
      {s.banner && <Banner b={s.banner} />}

      {!s.result && s.enemy && <EnemyWindow e={s.enemy} />}
      {!s.intro && !s.result && !visibleMessage && (s.menu === 'commands' || hasAllyEffects) && (
        <div class="nq-bottom-rail">
          {s.menu === 'commands' && (
            <div class="nq-bottom-command-slot">
              <CommandWindow s={s} store={store} />
              <div class="nq-command-notice" role="status">
                {s.commandNotice && <RubyLabel text={s.commandNotice} class="nq-win" />}
              </div>
            </div>
          )}
          {hasAllyEffects && (
            <div class="nq-party">
              {s.allies.map((a) => (
                <AllyRow key={a.id} a={a} active={s.allies.length > 1 && s.actorId === a.id && menuOpen} />
              ))}
            </div>
          )}
        </div>
      )}

      {!s.intro && !s.result && <ChargeControl s={s} store={store} />}

      {s.menu === 'skills' && (
        <>
          <button
            type="button"
            class="nq-menu-dismiss"
            aria-label={t('ui.back')}
            tabIndex={-1}
            onClick={() => backToCommands(store)}
          />
          <SkillList s={s} store={store} />
        </>
      )}
      {s.menu === 'items' && <ItemList s={s} store={store} />}
      {s.menu === 'swap' && <SwapList s={s} store={store} />}

      {s.question && <QuestionFrame host={s.question.host} title={s.question.skillName} />}
      {s.result && (
        <BattleResultPanel
          key={`${s.result.kind}-${s.result.recruitPhase ? 'recruit' : 'summary'}`}
          r={s.result}
          cursor={s.cursor}
          store={store}
        />
      )}
    </div>
  );
}
