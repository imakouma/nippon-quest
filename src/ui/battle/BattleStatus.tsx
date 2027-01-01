import { t } from '../i18n';
import { GameIcon } from '../GameIcon';
import { displayText } from '../ruby';
import { RubyLabel } from '../RubyLabel';
import type { AllyView, EnemyView, HudState, StatusEffectView } from './store';

/** いれかえ候補のHP。戦闘中のHPは頭上のプレートで表示する。 */
export function SwapHp({ value, max, label }: { value: number; max: number; label: string }) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const tone = ratio > 0.5 ? 'hp' : ratio > 0.2 ? 'hp-mid' : 'hp-low';
  return (
    <div
      class="nq-bar nq-bar-hp"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuenow={value}
      aria-valuemax={max}
    >
      <i class={`nq-fill-${tone}`} style={{ width: `${ratio * 100}%` }} />

      <span class="nq-bar-value" aria-hidden="true">
        {value}/{max}
      </span>
    </div>
  );
}

const statusPaths = {
  up: 'M7 12V2.5M2.5 7 7 2.5 11.5 7',
  down: 'M7 2v9.5M2.5 7 7 11.5 11.5 7',
  neutral: 'M5 3v8M9 3v8',
};

function StatusEffects({ effects }: { effects: StatusEffectView[] }) {
  if (effects.length === 0) return null;
  return (
    <div class="nq-effects" aria-label={t('battle.statusEffects')}>
      {effects.map((effect) => {
        return (
          <span
            key={effect.kind}
            class={`nq-effect nq-effect-${effect.direction}`}
            data-status-effect={effect.kind}
            aria-label={t('battle.statusEffectLabel', {
              name: t(`battle.status.${effect.kind}`),
              direction: t(`battle.statusDirection.${effect.direction}`),
              n: effect.turns,
            })}
          >
            <RubyLabel text={t(`battle.status.${effect.kind}`)} />
            <svg
              data-direction={effect.direction}
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 14 14"
            >
              <path
                d={statusPaths[effect.direction]}
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>{t('battle.statusTurns', { n: effect.turns })}</span>
          </span>
        );
      })}
    </div>
  );
}

export function EnemyWindow({ e }: { e: EnemyView }) {
  if (!e.isBoss && e.effects.length === 0) return null;
  return (
    <div class={`nq-panel ${e.isBoss ? 'nq-panel-boss' : ''}`}>
      <div class="nq-foe" role="group" aria-label={displayText(e.name)}>
        {e.isBoss && (
          <span class="nq-boss-tag">
            <GameIcon name="boss" scale={2} />
            <RubyLabel text={t('battle.boss')} />
          </span>
        )}
        <StatusEffects effects={e.effects} />
      </div>
    </div>
  );
}

export function AllyRow({ a }: { a: AllyView }) {
  if (a.effects.length === 0) return null;
  return (
    <div class={a.isHero ? 'nq-ally nq-ally-hero' : 'nq-ally'} role="group" aria-label={displayText(a.name)}>
      <GameIcon name={a.isHero ? 'hero' : `el-${a.element}`} scale={2} />
      <StatusEffects effects={a.effects} />
    </div>
  );
}

export function ComboBadge({ c }: { c: HudState['combo'] }) {
  return (
    <div key={c.count} class="nq-combo">
      <span class="nq-combo-n">{t('battle.comboBadge', { n: c.count })}</span>
      <span class="nq-combo-p">{t('battle.comboPower', { p: c.percent })}</span>
    </div>
  );
}
