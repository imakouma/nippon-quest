import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { NQ } from '../../rendering/palette';
import { overworldTilesetCanvas } from '../../rendering/overworld/fieldArt';
import { LOCKED_REGION_TILE } from '../../shared/regionVisibility';
import { areaMapTerrainColor } from './areaMapTerrain';
import { tOpt } from '../i18n';
import type { AreaMapView } from './areaMapTypes';

function drawTerrain(
  canvas: HTMLCanvasElement,
  map: AreaMapView,
  detailScale: 1 | 4 | 8,
  journal = false,
): void {
  canvas.width = map.width * detailScale;
  canvas.height = map.height * detailScale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const tileset = detailScale > 1 ? overworldTilesetCanvas() : null;
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tiles[y * map.width + x] ?? 0;
      if (tile === 3) continue;
      if (journal) {
        ctx.fillStyle =
          tile === LOCKED_REGION_TILE ? '#36404c' : tile === 153 || tile === 154 ? '#4e87d7' : '#cfe3a0';
        ctx.fillRect(x * detailScale, y * detailScale, detailScale, detailScale);
        continue;
      }
      const left = x * detailScale;
      const top = y * detailScale;
      if (tileset && tile > 0 && tile !== LOCKED_REGION_TILE) {
        const source = tile - 1;
        const sourceX = (source % 8) * 16;
        const sourceY = Math.floor(source / 8) * 16;
        if (sourceY < tileset.height) {
          ctx.drawImage(tileset, sourceX, sourceY, 16, 16, left, top, detailScale, detailScale);
          continue;
        }
      }
      ctx.fillStyle =
        tile === LOCKED_REGION_TILE && (x * 5 + y * 3) % 7 === 0 ? NQ.night : areaMapTerrainColor(tile);
      ctx.fillRect(left, top, detailScale, detailScale);
    }
  if (journal && map.journalRegions) {
    const owners: string[] = Array(map.width * map.height).fill('');
    const queue: number[] = [];
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++) {
        const i = y * map.width + x,
          tile = map.tiles[i],
          region = map.journalRegions.rows[y]?.[x];
        if (
          region &&
          region !== '.' &&
          tile !== 3 &&
          tile !== 153 &&
          tile !== 154 &&
          tile !== LOCKED_REGION_TILE
        ) {
          owners[i] = region;
          queue.push(i);
        }
      }
    for (let n = 0; n < queue.length; n++) {
      const i = queue[n]!,
        x = i % map.width,
        y = Math.floor(i / map.width);
      for (const j of [
        x > 0 ? i - 1 : -1,
        x + 1 < map.width ? i + 1 : -1,
        y > 0 ? i - map.width : -1,
        y + 1 < map.height ? i + map.width : -1,
      ]) {
        const tile = map.tiles[j];
        if (
          j >= 0 &&
          !owners[j] &&
          tile !== undefined &&
          tile !== 3 &&
          tile !== 153 &&
          tile !== 154 &&
          tile !== LOCKED_REGION_TILE
        ) {
          owners[j] = owners[i]!;
          queue.push(j);
        }
      }
    }
    ctx.fillStyle = '#59835c';
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++) {
        const i = y * map.width + x,
          owner = owners[i];
        if (
          owner &&
          ((x + 1 < map.width && owners[i + 1] && owners[i + 1] !== owner) ||
            (y + 1 < map.height && owners[i + map.width] && owners[i + map.width] !== owner))
        )
          ctx.fillRect(x * detailScale, y * detailScale, detailScale, detailScale);
      }
  }
}

export function useTerrain(map: AreaMapView, detailScale: 1 | 4 | 8, journal = false) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawTerrain(ref.current, map, detailScale, journal);
  }, [map.key, detailScale, journal]);
  return ref;
}

export function journalRegionLabels(map: AreaMapView) {
  return (
    map.journalRegions?.names.flatMap((name, index) => {
      if (!name) return [];
      const symbol = String.fromCharCode(97 + index);
      const points: Array<[number, number]> = [];
      map.journalRegions?.rows.forEach((row, y) =>
        [...row].forEach((value, x) => {
          const tile = map.tiles[y * map.width + x];
          if (value === symbol && tile !== undefined && tile !== LOCKED_REGION_TILE && tile !== 3)
            points.push([x, y]);
        }),
      );
      if (!points.length) return [];
      return [
        {
          name:
            tOpt(
              `field.journalRegionShort.${map.key.split('-field')[0]}.${map.journalRegions?.ids[index]}`,
            ) ?? name.replace(/エリア$/, ''),
          x: points.reduce((sum, point) => sum + point[0], 0) / points.length,
          y: points.reduce((sum, point) => sum + point[1], 0) / points.length,
        },
      ];
    }) ?? []
  );
}

type LabelBounds = { x: number; y: number; width: number; height: number };

/** Keep labels near their regions while avoiding text and markers. */
export function placeJournalLabels(
  labels: LabelBounds[],
  width: number,
  height: number,
  markers: LabelBounds[] = [],
) {
  const placed = [...markers];
  return labels.map((label) => {
    const clamp = (value: number, size: number, limit: number) =>
      Math.max(size / 2, Math.min(limit - size / 2, value));
    const origin = { x: clamp(label.x, label.width, width), y: clamp(label.y, label.height, height) };
    const fits = (x: number, y: number) =>
      placed.every(
        (other) =>
          Math.abs(x - other.x) >= (label.width + other.width) / 2 + 2 ||
          Math.abs(y - other.y) >= (label.height + other.height) / 2 + 2,
      );
    let best = origin;
    if (!fits(best.x, best.y)) {
      let distance = Infinity;
      for (let y = label.height / 2; y <= height - label.height / 2; y += 4)
        for (let x = label.width / 2; x <= width - label.width / 2; x += 4) {
          const d = (x - origin.x) ** 2 + (y - origin.y) ** 2;
          if (d < distance && fits(x, y)) {
            best = { x, y };
            distance = d;
          }
        }
    }
    placed.push({ ...label, ...best });
    return best;
  });
}

export function useJournalLabelLayout(
  enabled: boolean,
  regionLabels: ReturnType<typeof journalRegionLabels>,
  cell: number,
  mapWidth: number,
  mapHeight: number,
) {
  const mapCanvasRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!enabled || !canvas) return;
    const elements = [...canvas.querySelectorAll<HTMLElement>('.nq-journal-region-label')];
    const place = () => {
      const viewport = canvas.getBoundingClientRect();
      const scale = viewport.width / mapWidth;
      if (!scale) return;
      const markers = [...canvas.querySelectorAll('.nq-journal-map-dot, .nq-journal-map-here')].map(
        (marker) => {
          const bounds = marker.getBoundingClientRect();
          return {
            x: (bounds.left + bounds.width / 2 - viewport.left) / scale,
            y: (bounds.top + bounds.height / 2 - viewport.top) / scale,
            width: bounds.width / scale + 4,
            height: bounds.height / scale + 4,
          };
        },
      );
      const positions = placeJournalLabels(
        elements.map((element, index) => {
          const bounds = element.getBoundingClientRect();
          const centerY = bounds.top + bounds.height / 2;
          // The browser can position ruby readings above the label's own box.
          const halfHeight = Math.max(
            bounds.height / 2,
            ...[...element.querySelectorAll('rt')].map((ruby) => {
              const reading = ruby.getBoundingClientRect();
              return Math.max(centerY - reading.top, reading.bottom - centerY);
            }),
          );
          return {
            x: (regionLabels[index]!.x + 0.5) * cell,
            y: (regionLabels[index]!.y + 0.5) * cell,
            width: bounds.width / scale,
            height: (2 * halfHeight) / scale,
          };
        }),
        mapWidth,
        mapHeight,
        markers,
      );
      elements.forEach((element, index) => {
        element.style.left = `${positions[index]!.x}px`;
        element.style.top = `${positions[index]!.y}px`;
      });
    };
    place();
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) place();
    });
    return () => {
      active = false;
    };
  });
  return mapCanvasRef;
}
