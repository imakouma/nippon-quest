import type { RegionMiniView } from './RegionMiniMap';

export type AreaMarkKind =
  | 'town'
  | 'dungeon'
  | 'ship'
  | 'gate'
  | 'bridge'
  | 'tunnel'
  | 'rail'
  | 'boss'
  | 'sign-off'
  | 'sign-todo'
  | 'sign-done'
  /** 特産品の宝箱（あけたら うすく） */
  | 'box'
  | 'box-open';

export interface AreaMark {
  x: number;
  y: number;
  kind: AreaMarkKind;
  regionId?: string;
  /** 県境・交通入口だけが持つ、現在の通行可否。 */
  open?: boolean;
  /** 県境・交通入口の行先（RubyText）。 */
  destination?: string;
}

export interface AreaMapView {
  /** マップのキー（地形の絵をかき直すかどうかの目じるし） */
  key: string;
  width: number;
  height: number;
  /** background レイヤーのタイル番号（scripts/scaffold-maps.ts の TILE） */
  tiles: readonly number[];
  marks: AreaMark[];
  /** 主人公のマス（町・ダンジョンの中にいるときは、その入口） */
  hero: [number, number] | null;
  /** 周辺県を暗いシルエットで描き、現在県の位置関係を示す地方地図。 */
  region: RegionMiniView | null;
  journalRegions?: { rows: readonly string[]; names: readonly string[]; ids: readonly string[] } | null;
}

export interface PlaceOption {
  id: string;
  /** 場所の名前（RubyText） */
  name: string;
  icon: string;
  /** 地図の上の位置（この地図に無い場所は null） */
  at: [number, number] | null;
}
