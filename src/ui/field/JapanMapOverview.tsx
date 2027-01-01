import { useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { contourPath, gridOutlines, mapContext } from './mapContours';
import { drawAtlas } from './regionContext';
import { t } from '../i18n';
import { MenuIcon } from '../MenuIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { useModalFocus } from '../useModalFocus';
import {
  buildNationalMapHighlight,
  buildNationalMapRaster,
  NATIONAL_MAP_SIZE,
  type NationalMapRaster,
} from './nationalMapGeometry';
import type { MapRegionInfo } from './worldMapModel';

const RESOLUTION = 4;

export const JAPAN_GENERAL_REGIONS = [
  { id: 'hokkaido', nameKey: 'field.mapRegionHokkaido', sourceIds: ['hokkaido'] },
  { id: 'tohoku', nameKey: 'field.mapRegionTohoku', sourceIds: ['tohoku'] },
  { id: 'kanto', nameKey: 'field.mapRegionKanto', sourceIds: ['kanto'] },
  {
    id: 'chubu',
    nameKey: 'field.mapRegionChubu',
    sourceIds: ['hokuriku', 'koshinetsu', 'tokai'],
  },
  { id: 'kinki', nameKey: 'field.mapRegionKinki', sourceIds: ['kinki'] },
  { id: 'chugoku', nameKey: 'field.mapRegionChugoku', sourceIds: ['chugoku'] },
  { id: 'shikoku', nameKey: 'field.mapRegionShikoku', sourceIds: ['shikoku'] },
  {
    id: 'kyushu-okinawa',
    nameKey: 'field.mapRegionKyushuOkinawa',
    sourceIds: ['kyushu-okinawa'],
  },
] as const;

export function nationalRegionAt(raster: NationalMapRaster, x: number, y: number): number {
  const px = Math.floor(x);
  const py = Math.floor(y);
  if (px < 0 || py < 0 || px >= raster.width || py >= raster.height) return -1;
  const sourceIndex = raster.regionAt[py * raster.width + px] ?? -1;
  const sourceId = raster.sourceIds[sourceIndex];
  return JAPAN_GENERAL_REGIONS.findIndex((generalRegion) =>
    generalRegion.sourceIds.some((candidate) => candidate === sourceId),
  );
}

function drawJapanBase(
  canvas: HTMLCanvasElement,
  raster: NationalMapRaster,
  regions: readonly MapRegionInfo[],
  hereAreaId: string | undefined,
): void {
  drawAtlas(
    canvas,
    raster.width,
    raster.height,
    RESOLUTION,
    (x, y) => {
      const index = y * raster.width + x;
      const region = raster.regionAt[index]!;
      return region < 0 ? -1 : region * 64 + raster.areaAt[index]!;
    },
    (key) => {
      const area = regions[Math.floor(key / 64)]?.areas[key % 64];
      return area?.id === hereAreaId ? 'current' : area?.visited ? 'visited' : 'unknown';
    },
  );
}

function drawJapanHighlight(
  canvas: HTMLCanvasElement,
  raster: NationalMapRaster,
  selectedSourceIds: readonly string[],
): void {
  const { width, height } = raster;
  const ctx = mapContext(canvas, width, height, RESOLUTION);
  const { selected } = buildNationalMapHighlight(raster, selectedSourceIds);
  const rings = gridOutlines(width, height, (x, y) => (selected[y * width + x] ? 0 : -1)).get(0);
  if (!rings) return;
  const path = contourPath(rings);
  ctx.lineWidth = 2.4;
  ctx.shadowColor = '#ffbc31';
  ctx.shadowBlur = 3 * RESOLUTION;
  ctx.strokeStyle = '#ffe78c';
  ctx.stroke(path);
  // 県境と現在地の色を隠さないように、光は地方の外側だけに残す。
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill(path);
}

export interface JapanMapOverviewProps {
  regions: MapRegionInfo[];
  hereAreaId?: string;
  selectedGroup: number;
  preferredRegion?: MapRegionInfo;
  onSelectGroup: (index: number) => void;
  onOpen: (sourceRegionIndex: number) => void;
  onClose: () => void;
}

export function JapanMapOverview({
  regions,
  hereAreaId,
  selectedGroup,
  preferredRegion,
  onSelectGroup,
  onOpen,
  onClose,
}: JapanMapOverviewProps) {
  const mapCanvas = useRef<HTMLCanvasElement>(null);
  const highlightCanvas = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(dialogRef, '.nq-japan-region-list .nq-focus');
  const generalRegion = JAPAN_GENERAL_REGIONS[selectedGroup];
  const sourceRegions = generalRegion?.sourceIds
    .map((id) => regions.find((region) => region.id === id))
    .filter((region): region is MapRegionInfo => Boolean(region));
  const visited = sourceRegions?.flatMap((region) => region.areas).filter((area) => area.visited).length ?? 0;
  const total = sourceRegions?.reduce((sum, region) => sum + region.areas.length, 0) ?? 0;
  const raster = useMemo(() => buildNationalMapRaster(regions), [regions]);

  useEffect(() => {
    if (mapCanvas.current) drawJapanBase(mapCanvas.current, raster, regions, hereAreaId);
  }, [raster, regions, hereAreaId]);
  useEffect(() => {
    const selectedSourceIds = JAPAN_GENERAL_REGIONS[selectedGroup]?.sourceIds ?? [];
    if (highlightCanvas.current) drawJapanHighlight(highlightCanvas.current, raster, selectedSourceIds);
  }, [raster, selectedGroup]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLElement>('.nq-japan-region-list .nq-focus')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedGroup]);

  const pick = (index: number) => {
    if (!JAPAN_GENERAL_REGIONS[index] || index === selectedGroup) return;
    playSfx('move');
    onSelectGroup(index);
  };
  const openDefault = () => {
    const source =
      sourceRegions?.find((region) => region === preferredRegion) ??
      sourceRegions?.find((region) => region.areas.some((area) => area.id === hereAreaId)) ??
      sourceRegions?.[0];
    const index = source ? regions.indexOf(source) : -1;
    if (index >= 0) onOpen(index);
  };
  const live = useRef({
    selected: selectedGroup,
    count: JAPAN_GENERAL_REGIONS.length,
    pick,
    openDefault,
    onClose,
  });
  live.current = { selected: selectedGroup, count: JAPAN_GENERAL_REGIONS.length, pick, openDefault, onClose };
  // 地方と全国を切り替えた直後のキー入力も、表示中の地図で受け取る。
  useLayoutEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat && ['Escape', 'x', 'X', 'z', 'Z'].includes(event.key)) return;
      const inControl =
        event.target instanceof HTMLElement &&
        event.target.closest('button, input, select, textarea, [contenteditable="true"]');
      if (inControl && (event.key === 'Enter' || event.key === ' ')) return;
      const state = live.current;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
        state.pick((state.selected - 1 + state.count) % state.count);
      else if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
        state.pick((state.selected + 1) % state.count);
      else if (['Enter', ' ', 'z', 'Z'].includes(event.key)) {
        if (inControl instanceof HTMLButtonElement && dialogRef.current?.contains(inControl))
          inControl.click();
        else state.openDefault();
      } else if (['Escape', 'x', 'X'].includes(event.key)) state.onClose();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onMapClick = (event: MouseEvent) => {
    const element = event.currentTarget as HTMLCanvasElement;
    const box = element.getBoundingClientRect();
    const index = nationalRegionAt(
      raster,
      ((event.clientX - box.left) / box.width) * NATIONAL_MAP_SIZE,
      ((event.clientY - box.top) / box.height) * NATIONAL_MAP_SIZE,
    );
    if (index < 0) return;
    if (index === selectedGroup) openDefault();
    else pick(index);
  };

  return (
    <div
      ref={dialogRef}
      class="nq-wmap"
      role="dialog"
      aria-modal="true"
      aria-label={displayText(t('field.mapNationTitle'))}
      onClick={onClose}
    >
      <div class="nq-win nq-wmap-box" onClick={(event) => event.stopPropagation()}>
        <div class="nq-wmap-left">
          <div class="nq-wmap-region nq-japan-heading">
            <RubyLabel text={t('field.mapNationTitle')} class="nq-wmap-rname" />
          </div>
          <div class="nq-wmap-view nq-japan-view">
            <canvas ref={mapCanvas} class="nq-japan-map" onClick={onMapClick} aria-hidden="true" />
            <canvas ref={highlightCanvas} class="nq-japan-highlight" aria-hidden="true" />
          </div>
        </div>
        <div class="nq-wmap-right">
          <div class="nq-wmap-head">
            <span class="nq-wmap-title">
              <MenuIcon name="map" size={24} />
              {t('field.worldMap')}
            </span>
            <button type="button" class="nq-back" onClick={onClose}>
              × {t('ui.close')}
            </button>
          </div>
          <div class="nq-wmap-info nq-japan-info">
            <RubyLabel text={generalRegion ? t(generalRegion.nameKey) : ''} class="nq-wmap-aname" />
            <p>{t('field.mapNationPrefectures', { visited, total })}</p>
            <div class="nq-japan-region-list">
              {JAPAN_GENERAL_REGIONS.map((candidate, index) => (
                <button
                  key={candidate.id}
                  type="button"
                  class={`nq-opt ${index === selectedGroup ? 'nq-focus' : ''}`}
                  aria-pressed={index === selectedGroup}
                  onClick={() => (index === selectedGroup ? openDefault() : pick(index))}
                >
                  <RubyLabel text={t(candidate.nameKey)} />
                </button>
              ))}
            </div>
          </div>
          <div class="nq-wmap-foot nq-japan-foot">
            <div class="nq-japan-detail-buttons">
              {sourceRegions?.map((source) => (
                <button
                  key={source.id}
                  type="button"
                  class="nq-opt nq-wmap-go"
                  onClick={() => onOpen(regions.indexOf(source))}
                >
                  <MenuIcon name="map" size={18} />
                  {sourceRegions.length > 1 ? (
                    <RubyLabel text={source.name} />
                  ) : (
                    t('field.mapNationOpenRegion')
                  )}
                </button>
              ))}
            </div>
            <span class="nq-wmap-keys">{t('field.mapNationKeys')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
