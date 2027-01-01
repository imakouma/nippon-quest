import { equippedAppearance } from '../../core/progression/bag';
import type { ContentIndex } from '../../core/content/loader';
import type { GameState } from '../../core/state/schema';
import type { DialogueLine } from '../../ui/dialogue';
import type { MapTransitionRequest } from './mapTransitionPipeline';
import {
  parseInterPrefectureLinkObject,
  type InterPrefectureLink,
  type InterPrefectureLinkObjectSource,
} from './interPrefectureLink';
import { interactWithInterPrefectureLink, interPrefectureIsOpen } from './interPrefectureSceneFlow';

export interface PhaserInterPrefectureHost {
  busy: boolean;
  areaId(): string;
  content(): ContentIndex | undefined;
  gs(): GameState | undefined;
  devAll(): boolean;
  standStill(): void;
  root(name: 'travel'): HTMLDivElement;
  talk(lines: DialogueLine[]): Promise<void>;
  switchMap(request: MapTransitionRequest): void;
}

/** 県境のマスとScene遷移だけをまとめ、Overworldを進行ルールから分離する。 */
export class PhaserInterPrefectureController {
  private readonly links = new Map<number, InterPrefectureLink>();

  constructor(private readonly host: PhaserInterPrefectureHost) {}

  reset(): void {
    this.links.clear();
  }

  at(index: number): InterPrefectureLink | undefined {
    return this.links.get(index);
  }

  values(): IterableIterator<InterPrefectureLink> {
    return this.links.values();
  }

  entries(): IterableIterator<[number, InterPrefectureLink]> {
    return this.links.entries();
  }

  register(object: InterPrefectureLinkObjectSource, x: number, y: number, mapWidth: number): void {
    const link = parseInterPrefectureLinkObject(this.host.areaId(), object);
    if (link) this.links.set(y * mapWidth + x, link);
  }

  isOpen(link: InterPrefectureLink): boolean {
    const content = this.host.content();
    const game = this.host.gs();
    return content && game
      ? interPrefectureIsOpen(content.world, link, game.progress, this.host.devAll())
      : false;
  }

  async enter(link: InterPrefectureLink): Promise<void> {
    if (this.host.busy) return;
    const content = this.host.content();
    const game = this.host.gs();
    if (!content || !game) return;
    this.host.busy = true;
    this.host.standStill();
    const destination = await interactWithInterPrefectureLink({
      world: content.world,
      link,
      progress: game.progress,
      appearance: game.player && equippedAppearance(game),
      devAll: this.host.devAll(),
      areas: content.areas,
      travelRoot: this.host.root('travel'),
      talk: (lines) => this.host.talk(lines),
    });
    if (destination)
      this.host.switchMap({
        targetMap: destination.targetMap,
        spawnName: destination.targetSpawn,
        interPrefectureArrival: true,
        reason: 'warp',
      });
    else this.host.busy = false;
  }
}
