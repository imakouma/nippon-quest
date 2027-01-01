import { usesWalkInDoors, type TownId } from '../../shared/walkTowns';
import Phaser from 'phaser';
import '../../../experiments/aomori-3d/interior/room.css';
import labels from '../../../experiments/aomori-3d/content/appleTown.json';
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
  const { POST_UPDATE, PAUSE, SLEEP, SHUTDOWN } = Phaser.Scenes.Events;
  const walkIn = usesWalkInDoors(town);
  const { homes, availableDoor } = townDoorsteps(town, scene.cache.tilemap.get(town + '-town').data);
  let rooms: RoomCache | undefined;
  const load = async () => {
    const { RoomCache, visitRoom } = await import('../../../experiments/aomori-3d/interior/room');
    rooms ??= new RoomCache(homes);
    return { cache: rooms, visitRoom };
  };
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'apple-btn apple-enter';
  button.textContent = labels.enter;
  const inside = () => flow.activeReason === 'apple-room';
  const door = () => {
    if (scene.game.canvas.dataset.inputReady !== 'true') return;
    if (!scene.sys.isActive() || hidden() || locked() || flow.isRunning || locomotion.phase !== 'idle')
      return;
    const [x, z] = locomotion.tile();
    return availableDoor({ x, z });
  };
  const update = () => {
    const house = door();
    if (!house) {
      if (button.isConnected) button.remove();
      return;
    }
    if (button.dataset.door !== house.id) button.dataset.door = house.id;
    if (!button.isConnected) document.body.append(button);
  };
  const visit = async (house: House) => {
    button.remove();
    if (walkIn) {
      // The room owns the field input lock until exit, then wait for the held direction to be released.
      waitForRelease();
      scene.game.canvas.dataset.inputReady = 'false';
    } else scene.input.keyboard?.resetKeys();
    const result = await flow.run('apple-room', async ({ signal }) => {
      const { cache, visitRoom } = await load();
      return visitRoom(house, cache, {
        appearance: appearance(),
        signal,
        service: house.role !== 'home',
        shareMovementKeys: walkIn,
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
  const onKey = (event: KeyboardEvent) => {
    if (
      event.code !== 'KeyE' ||
      event.repeat ||
      event.defaultPrevented ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      !button.isConnected
    )
      return;
    event.preventDefault();
    void enter();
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
    button.remove();
    if (inside()) flow.cancel('town-inactive');
    rooms?.release();
  };

  if (!walkIn) {
    button.addEventListener('click', enter);
    window.addEventListener('keydown', onKey);
    scene.events.on(POST_UPDATE, update);
  }
  scene.events.on(PAUSE, suspend);
  scene.events.on(SLEEP, suspend);
  scene.events.once(SHUTDOWN, () => {
    document.removeEventListener('visibilitychange', releaseHidden);
    scene.events.off(POST_UPDATE, update);
    scene.events.off(PAUSE, suspend);
    scene.events.off(SLEEP, suspend);
    window.removeEventListener('keydown', onKey);
    button.removeEventListener('click', enter);
    suspend();
  });
  return { inside, enter: walkIn ? enter : undefined, load, prepare };
}
