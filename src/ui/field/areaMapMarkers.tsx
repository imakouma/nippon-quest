import { PixelIcon } from '../PixelIcon';
import { displayText } from '../ruby';
import type { AreaMark, AreaMarkKind } from './areaMapTypes';

const MARK_LABELS: Record<AreaMarkKind, string> = {
  town: 'まち',
  dungeon: 'ダンジョン',
  ship: '船',
  gate: '県境の門',
  bridge: '橋',
  tunnel: 'トンネル',
  rail: '鉄道',
  boss: 'ボス',
  'sign-off': 'まだ見つけていない名所',
  'sign-todo': 'まだ調べていない名所',
  'sign-done': '調べた名所',
  box: 'たからばこ',
  'box-open': 'あけたたからばこ',
};

/** 見た目のアイコンだけに頼らず、行先と通行可否まで読み上げる。 */
export function areaMarkAccessibleLabel(mark: AreaMark): string {
  const kind = MARK_LABELS[mark.kind];
  if (!mark.destination) return kind;
  const state = mark.open ? '通行可能' : '閉鎖中';
  return `${displayText(mark.destination)}へ向かう${kind}、${state}`;
}

export function MarkIcon({ kind, open }: Pick<AreaMark, 'kind' | 'open'>) {
  if (kind === 'sign-off') return <PixelIcon name="star-off" scale={2} />;
  if (kind === 'sign-todo')
    return (
      <span class="nq-amap-todo">
        <PixelIcon name="star" scale={2} />
      </span>
    );
  if (kind === 'sign-done') return <PixelIcon name="star" scale={2} />;
  if (kind === 'box') return <PixelIcon name="chest" scale={2} />;
  if (kind === 'box-open')
    return (
      <span style={{ opacity: 0.45 }}>
        <PixelIcon name="chest" scale={2} />
      </span>
    );
  // 中ボスは「？」（だれがいるかは行ってみるまでわからない）
  if (kind === 'boss') return <span class="nq-amap-boss">？</span>;
  const icon =
    kind === 'bridge' || kind === 'tunnel' || kind === 'rail' ? (
      <span aria-hidden="true">{{ bridge: '橋', tunnel: 'ト', rail: '鉄' }[kind]}</span>
    ) : (
      <PixelIcon name={kind} scale={2} />
    );
  return open === false ? <span aria-hidden="true">×{icon}</span> : icon;
}
