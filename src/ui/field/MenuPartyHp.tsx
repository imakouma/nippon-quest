import { MonsterThumbnail } from '../orchardBattle/MonsterThumbnail';
import type { MenuPartyMember } from '../../shared/menuModel';
import { t } from '../i18n';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';

const MINIMUM_SLOTS = 4;

export function MenuPartyHp({ members }: { members: readonly MenuPartyMember[] }) {
  if (!members.length) return null;
  return (
    <ul
      class="nq-menu-party-hp nq-win"
      aria-label={t('field.menuPartyHp')}
      tabIndex={members.length > MINIMUM_SLOTS ? 0 : undefined}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.stopPropagation();
        event.preventDefault();
        // iOS WebKit does not natively scroll this focused list with arrow keys.
        const list = event.currentTarget;
        const rowHeight = list.querySelector('li')?.offsetHeight ?? 0;
        list.scrollTop += event.key === 'ArrowDown' ? rowHeight : -rowHeight;
      }}
    >
      {members.map(({ id, name, art, monsterId, hp, maxHp }) => (
        <li key={id} class="nq-menu-party-member">
          {monsterId ? <MonsterThumbnail id={monsterId} /> : art && <img src={art} alt="" />}
          <div class="nq-menu-party-vitals">
            <RubyLabel text={name} />
            <span class="nq-menu-party-hp-value">
              {t('battle.hp')} {hp}/{maxHp}
            </span>
            <div
              class="nq-menu-party-hp-track"
              role="meter"
              aria-label={`${displayText(name)} ${t('battle.hp')}`}
              aria-valuemin={0}
              aria-valuemax={maxHp}
              aria-valuenow={hp}
            >
              <span style={{ width: `${(hp / maxHp) * 100}%` }} />
            </div>
          </div>
        </li>
      ))}
      {Array.from({ length: Math.max(0, MINIMUM_SLOTS - members.length) }, (_, index) => (
        <li key={`empty-${index}`} class="nq-menu-party-member nq-menu-party-empty">
          <RubyLabel text={t('field.menuPartyEmpty')} />
        </li>
      ))}
    </ul>
  );
}
