import { iconUrl } from '../rendering/icons';

/** 一覧・地図・バトルで共有する、文字と併用するイラスト。 */
export function GameIcon({ name, scale = 3, class: cls }: { name: string; scale?: number; class?: string }) {
  const url = iconUrl(name);
  if (!url) return null;
  return (
    <img
      class={`nq-picon ${cls ?? ''}`}
      src={url}
      width={8 * scale}
      height={8 * scale}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}
