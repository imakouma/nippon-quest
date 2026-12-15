import { t } from '../i18n';
import type { CommandKind, SubjectGaugeView } from './store';

const paths: Record<CommandKind, string> = {
  skill: 'M13 1L3 13H10L8 23L21 9H14L17 1Z',
  attack: 'M12 0L15 8L23 5L19 13L24 18L15 17L12 24L9 17L0 19L5 12L0 5L9 8Z',
  item: 'M3 10Q3 7 6 7H18Q21 7 21 10V19Q21 21 19 21H5Q3 21 3 19ZM8 7V5Q8 3 10 3H14Q16 3 16 5V7M3 12Q12 16 21 12M12 13V16',
  swap: 'M2 8H20M15 3L20 8L15 13M22 16H4M9 11L4 16L9 21',
  flee: 'M11 3H5Q3 3 3 5V19Q3 21 5 21H11M10 12H22M17 7L22 12L17 17',
  recruit: 'M12 21C9 18 1 13 1 7C1 1 9 0 12 6C15 0 23 1 23 7C23 13 15 18 12 21Z',
};

export function OrchardCommandIcon({ kind }: { kind: CommandKind }) {
  const line = kind === 'swap' || kind === 'item' || kind === 'flee';
  return (
    <span class="nq-orchard-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill={line ? 'none' : 'currentColor'}
        stroke={line ? 'currentColor' : 'none'}
        stroke-width="2.25"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d={paths[kind]} />
      </svg>
    </span>
  );
}

/** 教科ごとの実数とオトモ補正。読み上げには既存のゲージ説明を使う。 */
export function OrchardGauges({ gauges }: { gauges: SubjectGaugeView[] }) {
  return (
    <span class="nq-orchard-gauges" aria-hidden="true">
      {gauges.map((g) => {
        const ratio = g.max > 0 ? Math.max(0, Math.min(1, g.value / g.max)) : 0;
        return (
          <span key={g.subject} class="nq-orchard-gauge" data-subject={g.subject}>
            <span>
              {t(`subjects.${g.subject}`)}
              {g.boosted && '↑'}
            </span>
            <span class="nq-orchard-track">
              <i style={{ width: `${ratio * 100}%` }} />
            </span>
            <b>{g.value}</b>
          </span>
        );
      })}
    </span>
  );
}
