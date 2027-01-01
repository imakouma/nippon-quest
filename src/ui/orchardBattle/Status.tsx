import { MonsterThumbnail } from './MonsterThumbnail';
import type { Combatant } from '../../core/battle/types';
import type { EnemyView } from '../battle/store';
import ja from '../../../content/i18n/orchard-battle.json';
import { displayText } from '../ruby';
import { GameIcon } from '../GameIcon';
import { t } from '../i18n';
import './plates.css';

type PlateActor =
  | Pick<Combatant, 'name' | 'level' | 'hp' | 'stats' | 'element'>
  | Pick<EnemyView, 'name' | 'level' | 'hp' | 'maxHp' | 'element'>;
function Health({ actor }: { actor: PlateActor }) {
  const maxHp = 'maxHp' in actor ? actor.maxHp : actor.stats.hp;
  const fraction = actor.hp / maxHp;
  return (
    <div
      class="bar"
      role="meter"
      aria-label={actor.name + ' ' + ja.hp}
      aria-valuemin={0}
      aria-valuemax={maxHp}
      aria-valuenow={actor.hp}
    >
      <div
        style={{
          width: fraction * 100 + '%',
          backgroundColor: fraction <= 0.2 ? '#ff6852' : fraction <= 0.5 ? '#ffca4d' : '#4be5a1',
        }}
      />
      <span>
        {actor.hp} / {maxHp}
      </span>
    </div>
  );
}

type Slot = 'enemy' | 'player' | 'ally' | 'left' | 'right' | 'reserve';

export function Status({ actor, side, monsterId }: { actor: PlateActor; side: Slot; monsterId?: string }) {
  const name = displayText(actor.name);
  const nameLimit = side === 'left' || side === 'right' || side === 'reserve' ? 4.5 : 6;
  return (
    <section
      class={'status ' + side}
      aria-label={name}
      aria-description={side === 'ally' ? ja.lead : undefined}
    >
      {side === 'reserve' && monsterId && <MonsterThumbnail className="portrait" id={monsterId} />}
      <div class="stats">
        <div class="row">
          {side === 'player' ? (
            <GameIcon name="hero" scale={2} />
          ) : (
            <span class="status-element" role="img" aria-label={t('elements.' + actor.element)}>
              <GameIcon name={`el-${actor.element}`} scale={2} />
            </span>
          )}
          <strong
            class={side === 'enemy' ? 'nq-foe-name' : undefined}
            style={
              name.length > nameLimit
                ? { fontSize: Math.max(0.75, nameLimit / name.length) + 'em' }
                : undefined
            }
          >
            {name}
          </strong>
          <span class="level">
            {ja.level}
            {actor.level}
          </span>
        </div>
        <Health actor={actor} />
      </div>
    </section>
  );
}
