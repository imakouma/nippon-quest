import type { TownId } from '../../shared/walkTowns';
import Phaser from 'phaser';
import '../../../experiments/aomori-3d/interior/room.css';
import { townDoorsteps, type House } from '../../../experiments/aomori-3d/interior/doorsteps';
import type { RoomCache } from '../../../experiments/aomori-3d/interior/room';
import type { HeroAppearance } from '../../rendering/characters';
import type { FieldFlowRuntime } from './fieldFlowRuntime';
import type { PlayerLocomotionController } from './playerLocomotionController';

export interface AppleDoorPorts {
  flow: FieldFlowRuntime;
  hidden(): boolean;
  locked(): boolean;
  waitForRelease(): void;
  appearance(): HeroAppearance | undefined;
  talkAt(x: number, y: number): void;
}

/** Keep the outdoor tile and its original interaction intact while the player visits the room. */
export function attachAppleDoor(
  scene: Phaser.Scene,
  locomotion: PlayerLocomotionController,
  { flow, hidden, locked, waitForRelease, appearance, talkAt }: AppleDoorPorts,
  town: TownId,
) {
  const { PAUSE, SLEEP, SHUTDOWN } = Phaser.Scenes.Events;
  const { homes, availableDoor } = townDoorsteps(town, scene.cache.tilemap.get(town + '-town').data);
  let rooms: RoomCache | undefined;
  const load = async () => {
    const { RoomCache, visitRoom } = await import('../../../experiments/aomori-3d/interior/room');
    rooms ??= new RoomCache(homes);
    return { cache: rooms, visitRoom };
  };
  const inside = () => flow.activeReason === 'apple-room';
  const door = () => {
    if (scene.game.canvas.dataset.inputReady !== 'true') return;
    if (!scene.sys.isActive() || hidden() || locked() || flow.isRunning || locomotion.phase !== 'idle')
      return;
    const [x, z] = locomotion.tile();
    return availableDoor({ x, z });
  };
  const visit = async (house: House) => {
    // Keep the outdoor direction locked until any movement held across the visit is released.
    waitForRelease();
    scene.game.canvas.dataset.inputReady = 'false';
    const result = await flow.run('apple-room', async ({ signal }) => {
      const { cache, visitRoom } = await load();
      return visitRoom(house, cache, {
        appearance: appearance(),
        signal,
        service: house.role !== 'home',
        shareMovementKeys: true,
      });
    });
    // Finish the room flow before handing control to the original shop / arena dialogue.
    if (result === 'talk' && house.keeper && scene.sys.isActive()) talkAt(house.keeper.x, house.keeper.z);
  };
  const enter = () => {
    const house = door();
    if (!house) return false;
    void visit(house);
    return true;
  };
  const prepare = () => {
    if (!rooms || document.hidden || flow.isRunning || locked()) return;
    const [x, z] = locomotion.tile();
    rooms.approach(x, z, appearance());
  };
  const releaseHidden = () => {
    if (document.hidden && !inside()) rooms?.release();
  };
  document.addEventListener('visibilitychange', releaseHidden);
  const suspend = () => {
    if (inside()) flow.cancel('town-inactive');
    rooms?.release();
  };

  scene.events.on(PAUSE, suspend);
  scene.events.on(SLEEP, suspend);
  scene.events.once(SHUTDOWN, () => {
    document.removeEventListener('visibilitychange', releaseHidden);
    scene.events.off(PAUSE, suspend);
    scene.events.off(SLEEP, suspend);
    suspend();
  });
  return { inside, enter, load, prepare };
}
