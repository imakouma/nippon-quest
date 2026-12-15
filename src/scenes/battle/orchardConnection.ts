import { hasWestJapanModel } from '../../rendering/orchardBattle/westRoster';
import { arenaForPreview } from './orchardSelection';
import { isLocalDevelopmentUrl } from '../../core/localDevelopment';
import type { BattleEvent, BattleState } from '../../core/battle/types';
import type { ContentIndex } from '../../core/content/loader';
import type { BackdropKind } from '../../rendering/battle/pixelArt';
import type { HudStore } from '../../ui/battle/store';
import type { BattleLaunchData } from './contracts';
import type { mountField } from './orchardField';

export function battleGround(
  opts: Pick<BattleLaunchData, 'zone' | 'ground'>,
  boss: boolean,
  url = typeof window === 'undefined' ? undefined : new URL(window.location.href),
): BackdropKind {
  const selected = url && arenaForPreview(url);
  if (selected) return selected;
  if (boss) return 'boss';
  if (opts.zone === 'dungeon') return 'dungeon';
  return opts.ground && opts.ground !== 'grass' ? opts.ground : 'field';
}

export function usesOrchard(
  url: URL,
  launch: Pick<BattleLaunchData, 'enemyId' | 'encounterSource' | 'presentation'>,
  dev: boolean,
) {
  if (launch.presentation === 'side') return false;
  // Preserve the original comparison and layout fixtures at the existing debug URL.
  if (isLocalDevelopmentUrl(url, dev)) {
    const mode = url.searchParams.get('battleView');
    if (mode === 'depth' || (url.searchParams.get('debug') === 'battle' && mode !== '3d')) return false;
  }
  return (
    hasWestJapanModel(launch.enemyId) ||
    launch.enemyId.startsWith('aomori-') ||
    launch.encounterSource.type === 'aomori-rival'
  );
}

export function connectOrchard(
  root: HTMLElement,
  launch: BattleLaunchData,
  hud: HudStore,
  state: () => BattleState,
  content: ContentIndex,
) {
  if (!usesOrchard(new URL(window.location.href), launch, import.meta.env.DEV)) return;
  let field: ReturnType<typeof mountField>;
  let disposed = false;
  const dispose = () => {
    disposed = true;
    field?.dispose();
    field = undefined;
  };
  void import('./orchardField')
    .then(({ mountField }) => {
      if (!disposed && root.isConnected) {
        field = mountField(root, hud, state, content, battleGround(launch, state().isBossBattle), dispose);
      }
    })
    .catch((err: unknown) => {
      dispose();
      console.warn('3D battle unavailable', err);
    });
  return {
    dispose,
    anchor(id: string) {
      return field?.anchor(id);
    },
    async play(event: BattleEvent) {
      try {
        await field?.play(event);
      } catch (err) {
        dispose();
        console.warn('3D battle interrupted', err);
      }
    },
  };
}
