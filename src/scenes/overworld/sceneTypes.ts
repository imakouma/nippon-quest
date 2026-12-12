import type { BattleSceneData } from '../battle/contracts';
import type { MapTransitionRequest } from './mapTransitionPipeline';
import type Phaser from 'phaser';
import type { Area, Monster, Motif, Region } from '../../core/content/schemas';
import type { MapBase } from './mapModels';

export interface TiledProperty {
  name: string;
  value: unknown;
}

export type TiledObject = Phaser.Types.Tilemaps.TiledObject;

/** 地図に出すマップ（県のフィールド。島にいるときは その島） */
export interface BaseMap extends MapBase {
  key: string;
  /** 地図の名前（RubyText） */
  name: string;
  width: number;
  height: number;
  tiles: readonly number[];
  objects: TiledObject[];
  indoorEntrance: [number, number] | null;
}
export type RootName = 'hud' | 'title' | 'fx' | 'dialogue' | 'travel';

export interface FieldTrigger {
  id: string;
  /** 近づいただけで始めるか（once のイベント・取ったスタンプは false） */
  auto: () => boolean;
  run: () => Promise<void>;
}

export interface Chest {
  key: string;
  itemId: string;
  itemName: string;
  count: number;
  sprite: Phaser.GameObjects.Image;
  /** 特産品の宝箱（あけると 特産品の説明が出て、その特産品が もらえる） */
  specialty?: { area: Area; motif: Motif; stamp: string };
}

export interface MidBoss {
  tile: number;
  def: Monster;
  parts: Phaser.GameObjects.GameObject[];
  /** オーラの光のつぶを出しつづけるタイマー */
  sparks?: Phaser.Time.TimerEvent;
}

/** 名所エリアの 関所（エリアの さかいの 門。openedBy の エリアの ぬしを たおすと ひらく） */
export interface RegionGate {
  tile: number;
  between: [string, string];
  openedBy: string;
  sprite: Phaser.GameObjects.Image;
}

/** 名所エリアの ぬし（名所の そばに 立つ「？」マーク） */
export interface RegionBoss {
  regionId: string;
  region: Region;
  boss: MidBoss;
}

/** 名所の ★ 看板 */
export interface Sign {
  /** dex.motifs に入る名所スタンプ。持っている＝その名所を見つけた */
  stamp: string;
  found: () => boolean;
  /** 見つけた・チャレンジを終えた あとに、★ の色と「！」をいまの進みぐあいに合わせる */
  refresh: () => void;
}

export type DebugBattle = Omit<BattleSceneData, 'zone'> & { zone?: 'field' | 'dungeon' };

export interface OverworldSceneData {
  mapKey?: string;
  spawnName?: string;
  /** 地図のワープ：このマス（のとなりの歩けるマス）に立つ。spawnName より優先 */
  spawnTile?: [number, number];
  exactSpawn?: boolean;
  interPrefectureArrival?: boolean;
  transitionRequest?: MapTransitionRequest;
  /** ?debug=battle のとき、マップに入ってすぐバトルを始める */
  debugBattle?: DebugBattle | null;
}
