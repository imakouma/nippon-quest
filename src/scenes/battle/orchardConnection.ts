import type { Strike } from '../../rendering/orchardBattle/battleBlocking';
import type { HeroAppearance, HeroBattlePose } from '../../rendering/characters';
import { arenaForPreview } from './orchardSelection';
import { show3dError } from '../../ui/require3d';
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

const loadOrchardField = () => import('./orchardField');

export function preloadOrchardBattle() {
  // The connection retries the import and handles any error when the scene starts.
  void loadOrchardField().catch(() => {});
}

export function connectOrchard(
  root: HTMLElement,
  launch: BattleLaunchData,
  hud: HudStore,
  state: () => BattleState,
  content: ContentIndex,
  appearance: HeroAppearance,
  heroPose?: () => HeroBattlePose,
) {
  const url = new URL(window.location.href);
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
  const unavailable = (cause?: unknown) => {
    if (disposed) return;
    dropField();
    if (root.isConnected) {
      root.append(curtain);
      show3dError(cause);
    }
  };
  const ready = loadOrchardField()
    .then(({ mountField }) => {
      if (!disposed && root.isConnected) {
        const kind = battleGround(launch, state().isBossBattle, url);
        field = mountField(root, hud, state, content, kind, unavailable, appearance, heroPose);
        if (!field) unavailable();
      }
    })
    .catch((err: unknown) => {
      unavailable(err);
      console.warn('3D battle unavailable', err);
    });
  return {
    handlesSkill: (event: BattleEvent) =>
      field !== undefined &&
      event.t === 'act' &&
      event.command === 'skill' &&
      state().log.some((item) => item.t === 'damage' && item.actionId === event.actionId && item.amount > 0),
    async reveal(duration: number) {
      await ready;
      if (!field || !curtain.isConnected) return false;
      const fade = curtain.animate([{ opacity: 1 }, { opacity: 0 }], duration);
      const remove = () => {
        if (!disposed) curtain.remove();
      };
      void fade.finished.then(remove, remove);
      return true;
    },
    dispose() {
      dropField();
      curtain.remove();
    },
    enter() {
      field?.enter();
    },
    step(on: boolean) {
      field?.step(on);
    },
    victory() {
      field?.victory();
    },
    levelUp(uid?: string) {
      field?.levelUp(uid);
    },
    setGuard(id?: string) {
      field?.setGuard(id);
    },
    anchor(id: string) {
      return field?.anchor(id);
    },
    async play(event: BattleEvent, strike?: Strike) {
      try {
        await field?.play(event, strike);
      } catch (err) {
        unavailable();
        console.warn('3D battle interrupted', err);
      }
    },
  };
}
