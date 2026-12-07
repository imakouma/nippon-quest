import Phaser from 'phaser';
import type { GameState } from '../../core/state/schema';
import { music, type MusicSession, type MusicTrack } from '../../ui/bgm';

export function attachSceneMusic(scene: Phaser.Scene, track: MusicTrack): MusicSession {
  const volume = () => (scene.registry.get('game') as GameState | undefined)?.settings.bgmVolume ?? 0.6;
  const session = music.start(track, volume());
  const syncVolume = () => session.setVolume(volume());
  const syncInitialVolume = (_parent: unknown, key: string) => {
    if (key === 'game') syncVolume();
  };
  const stop = () => {
    scene.registry.events.off('setdata', syncInitialVolume);
    scene.registry.events.off('changedata-game', syncVolume);
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, stop);
    scene.events.off(Phaser.Scenes.Events.DESTROY, stop);
    session.stop();
  };
  scene.registry.events.on('setdata', syncInitialVolume);
  scene.registry.events.on('changedata-game', syncVolume);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  scene.events.once(Phaser.Scenes.Events.DESTROY, stop);
  return session;
}
