import type { AdventureGoal } from '../../shared/adventureJournal';
import { t } from '../i18n';
import { RubyLabel } from '../RubyLabel';
import { JournalIcon } from './JournalIcon';

export function AdventureJournal({
  goals,
  selected,
  onSelect,
}: {
  goals: AdventureGoal[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  if (!goals.length)
    return (
      <div class="nq-amap-empty" role="status">
        <RubyLabel text={t('field.journalEmpty')} />
      </div>
    );
  return (
    <ul class="nq-amap-list">
      {goals.map((entry) => (
        <li key={entry.id}>
          <button
            type="button"
            class={`nq-opt nq-journal-goal ${entry.id === selected ? 'nq-focus' : ''}`}
            aria-pressed={entry.id === selected}
            onClick={() => onSelect(entry.id)}
          >
            <span class={`nq-journal-icon nq-journal-icon-${entry.kind}`} aria-hidden="true">
              <JournalIcon kind={entry.kind} />
            </span>
            <span class="nq-journal-goal-text">
              <RubyLabel text={entry.title} />
              <small>
                <RubyLabel text={entry.detail} />
              </small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
