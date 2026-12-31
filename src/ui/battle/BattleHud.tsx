import { MonsterThumbnail } from '../orchardBattle/MonsterThumbnail';
/**
 * バトル画面の DOM オーバーレイ（リアルタイム・コマンドゲージバトル）。サイドビュー（敵が左・味方が右）の SFC 風 RPG：
 *  - 上：左に敵、右にメッセージ。下：左にコマンド、右に仲間の窓（名前・Lv・HP ゲージ）
 *  - 敵の 足もと：こうげきタイマー（たまると こうげきして くる。もうすぐなら 赤く 点めつ）
 *  - チャージ操作と教科ゲージは主人公のHP枠の左に独立して配置する。
 *  - 下：メッセージ窓、コマンドは下の左に 2 列 × 2 段。わざ・どうぐ・いれかえは下から大きな窓
 *  - 問題の 枠の 見出しには 問題の 残り時間を表示する。
 * ロジックは持たない。HudStore を読んで描き、操作は store.dispatch() で Battle シーンへ返す。
 */
import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { SubjectChip } from '../chips';
import { t } from '../i18n';
import { PixelIcon } from '../PixelIcon';
import { QuestionFrame } from '../QuestionFrame';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { TypedText, useTypewriter } from '../typewriter';
import { useHud, type BannerView, type HudState, type HudStore, type PopupView } from './store';
import { BattleResultPanel } from './BattleResultPanel';
import { AllyRow, Bar, ComboBadge, EnemyWindow } from './BattleStatus';
import { pickBattleHudOption, useBattleHudInput } from './useBattleHudInput';
import { ChargeControl } from './ChargeControl';
import { OrchardCommandIcon } from './OrchardHud';
import { SkillList } from './SkillList';
import './battle.css';
import './orchard.css';

/** auto メッセージを読み終えてから次へ進むまで */
const AUTO_ADVANCE_MS = 1100;

// ───────────────────────── 小さな部品 ─────────────────────────

function Heart({ broken = false }: { broken?: boolean }) {
  return (
    <span class={`nq-heart ${broken ? 'nq-heart-broken' : ''}`} aria-hidden="true">
      ♥
    </span>
  );
}

// ───────────────────────── メニュー ─────────────────────────

function Cursor({ on }: { on: boolean }) {
  return <span class="nq-cur">{on ? <Heart /> : null}</span>;
}

function backToCommands(store: HudStore): void {
  playSfx('back');
  store.dispatch({ t: 'back' });
}

/** コマンド窓（2 列 × 2 段）。下のメッセージ窓の左に出る */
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
            <Cursor on={focused} />
            <PixelIcon name={`cmd-${c.kind}`} scale={2} />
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
  icon: string;
  title: string;
  store: HudStore;
  extra?: JSX.Element;
}) {
  return (
    <div class="nq-menu-head">
      <span class="nq-menu-title">
        <PixelIcon name={icon} scale={3} />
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
      <MenuHead icon="cmd-item" title={t('cmd.item')} store={store} />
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
      <MenuHead icon="cmd-swap" title={t('cmd.swap')} store={store} />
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
              <PixelIcon name={`el-${w.element}`} scale={2} />
              <RubyLabel text={w.name} class="nq-opt-name" />
              <span class="nq-opt-side nq-opt-swap">
                {w.passive && <PixelIcon name={`subj-${w.passive}`} scale={2} />}
                <span>
                  {t('battle.lv')}
                  {w.level}
                </span>
                <Bar
                  value={w.hp}
                  max={w.maxHp}
                  kind="hp"
                  label={`${displayText(w.name)} ${t('battle.hp')}`}
                  showValue
                />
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
        {b.kind === 'perfect' && <PixelIcon name="star" scale={4} />}
        <RubyLabel text={b.text} />
        {b.kind === 'perfect' && <PixelIcon name="star" scale={4} />}
      </div>
      {b.sub && (
        <div class="nq-banner-sub">
          <RubyLabel text={b.sub} />
        </div>
      )}
    </div>
  );
}

function Popups({ list }: { list: PopupView[] }) {
  return (
    <>
      {list.map((p) => (
        <div
          key={p.id}
          class={`nq-pop nq-pop-${p.kind}`}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          style={{ left: `${p.x}px`, top: `${p.y}px` }}
        >
          {p.text}
        </div>
      ))}
    </>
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
  const bossBattle = !!s.enemy?.isBoss;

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
              ▼
            </span>
          )}
        </div>
      )}

      {s.combo.count >= 2 && !s.result && <ComboBadge c={s.combo} />}

      <Popups list={s.popups} />
      {s.banner && <Banner b={s.banner} />}

      <div class={`nq-panel ${bossBattle ? 'nq-panel-boss' : ''}`}>
        {s.enemy && <EnemyWindow e={s.enemy} />}
      </div>
      {!s.intro && !s.result && !visibleMessage && (
        <div class="nq-bottom-rail">
          {s.menu === 'commands' && (
            <div class="nq-bottom-command-slot">
              <CommandWindow s={s} store={store} />
              <div class="nq-command-notice" role="status">
                {s.commandNotice && <RubyLabel text={s.commandNotice} class="nq-win" />}
              </div>
            </div>
          )}
          {s.menu !== 'commands' && <div class="nq-bottom-command-spacer" aria-hidden="true" />}
          <div class="nq-party">
            {s.allies.map((a) => (
              <AllyRow key={a.id} a={a} active={s.allies.length > 1 && s.actorId === a.id && menuOpen} />
            ))}
          </div>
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
      {s.question && s.shake > 0 && <div key={s.shake} class="nq-hitflash" aria-hidden="true" />}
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
