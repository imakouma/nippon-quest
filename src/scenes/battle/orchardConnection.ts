import type { HeroAppearance } from '../../rendering/characters';
import { hasWestJapanModel } from '../../rendering/orchardBattle/westRoster';
import { hasEastJapanModel } from '../../rendering/orchardBattle/eastRoster';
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
    hasEastJapanModel(launch.enemyId) ||
    launch.enemyId.startsWith('aomori-') ||
    launch.encounterSource.type === 'aomori-rival'
  );
}

const loadOrchardField = () => import('./orchardField');

export function preloadOrchardBattle(
  launch: Pick<BattleLaunchData, 'enemyId' | 'encounterSource' | 'presentation'>,
) {
  if (usesOrchard(new URL(window.location.href), launch, import.meta.env.DEV))
    void loadOrchardField().catch(() => {
      // The battle connection handles load errors and leaves the 2D stage in place.
    });
}

export function connectOrchard(
  root: HTMLElement,
  launch: BattleLaunchData,
  hud: HudStore,
  state: () => BattleState,
  content: ContentIndex,
  appearance: HeroAppearance,
) {
  if (!usesOrchard(new URL(window.location.href), launch, import.meta.env.DEV)) return;
  const curtain = document.createElement('div');
  curtain.className = 'nq-orchard-entrance';
  curtain.setAttribute('aria-hidden', 'true');
  root.append(curtain);

  let field: ReturnType<typeof mountField>;
  let disposed = false;
  const dropField = () => {
    disposed = true;
    field?.dispose();
    field = undefined;
  };
  const ready = loadOrchardField()
    .then(({ mountField }) => {
      if (!disposed && root.isConnected) {
        field = mountField(
          root,
          hud,
          state,
          content,
          battleGround(launch, state().isBossBattle),
          dropField,
          appearance,
        );
      }
    })
    .catch((err: unknown) => {
      dropField();
      console.warn('3D battle unavailable', err);
    });
  return {
    handlesSkill: (event: BattleEvent) =>
      field !== undefined &&
      event.t === 'act' &&
      event.command === 'skill' &&
      state().log.some((item) => item.t === 'damage' && item.actionId === event.actionId && item.amount > 0),
    async reveal(duration: number) {
      // A late module must not replace the stage once the entrance has begun.
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([ready, new Promise<void>((resolve) => (timeout = setTimeout(resolve, 450)))]);
      } finally {
        clearTimeout(timeout);
      }
      if (!field) dropField();
      if (!curtain.isConnected) return;
      const fade = curtain.animate([{ opacity: 1 }, { opacity: 0 }], duration);
      void fade.finished.then(
        () => curtain.remove(),
        () => curtain.remove(),
      );
    },
    dispose() {
      dropField();
      curtain.remove();
    },
    anchor(id: string) {
      return field?.anchor(id);
    },
    async play(event: BattleEvent) {
      try {
        await field?.play(event);
      } catch (err) {
        dropField();
        console.warn('3D battle interrupted', err);
      }
    },
  };
}
