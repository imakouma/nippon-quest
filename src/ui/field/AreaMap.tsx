/**
 * 地図の部品。左上の小さな地図（HUD の場所の窓の中）と、ひらいたときの県の大きな地図。
 *  - 小さな地図：現在県の詳細地形と、周辺県の暗いシルエットを位置関係どおりに表示する
 *  - 大きな地図：県のフィールドの全体（入口・★ 看板・中ボスは「？」）と、「いったことの ある ばしょ」
 *    （町・ダンジョン・島・見つけた名所）。えらんでワープできる
 * ロジックは持たない（何を描くか・どこへ行けるかは Overworld が計算して渡す）。
 * 操作：↑↓ えらぶ / Z・Enter ワープ / X・Esc・M とじる。地図のしるしをタップしても選べる。
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { PixelIcon } from '../PixelIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { useModalFocus } from '../useModalFocus';
import { terrainDetailScale } from './areaMapTerrain';
import { useTerrain, journalRegionLabels, placeJournalLabels } from './journalMapTerrain';
import { MarkIcon, areaMarkAccessibleLabel } from './areaMapMarkers';
export { areaMarkAccessibleLabel } from './areaMapMarkers';
import type { AreaMapView, PlaceOption } from './areaMapTypes';
export type { AreaMark, AreaMarkKind, AreaMapView, PlaceOption } from './areaMapTypes';
import type { AdventureGoal } from '../../shared/adventureJournal';
import { AdventureJournal } from './AdventureJournal';
import { drawRegionContext } from './regionContext';
import './field.css';

/** 大きな地図の枠の内側（.nq-wmap-view と同じ 400px） */
/** 県マップは見出しと操作バーを含めて540pxの画面内に収める。 */
const AREA_VIEW = 344;

/**
 * 等倍では1マス1ドット、拡大時はフィールド本編のタイル原画で細かく描き直す。
 * 海（3）はかかない。県外の陸も mapModels が詳細レイヤーから外すため、
 * 下にかさねた地方地図の暗い隣県シルエットが見える。
 */
const cellCenter = (x: number, y: number, cell: number) => ({
  left: x * cell + cell / 2,
  top: y * cell + cell / 2,
});

export interface AreaMapOverlayProps {
  map: AreaMapView;
  /** 地図の名前（RubyText） */
  title: string;
  /** フィールド本編と同じ主人公の正面絵（24×32）。拡大しても汎用アイコンに見えないようにする。 */
  heroArt: string;
  places: PlaceOption[];
  goals?: AdventureGoal[];
  selectedGoalId?: string | null;
  initialGoalId?: string | null;
  initialMode?: 'places' | 'goals';
  onSelectGoal?: (id: string) => void;
  onGo: (id: string) => void;
  /** にほんちず（ほかの県へ）を ひらく。左上の地図から えらべるように */
  worldLabel: string;
  onWorldMap: () => void;
  onClose: () => void;
}

/** ひらいた地図：地図の全体と「いったことの ある ばしょ」。えらんだ場所へワープする。にほんちずへも ここから */
export function AreaMapOverlay({
  map,
  title,
  heroArt,
  places,
  goals = [],
  selectedGoalId = null,
  initialGoalId = null,
  initialMode,
  onSelectGoal,
  onGo,
  worldLabel,
  onWorldMap,
  onClose,
}: AreaMapOverlayProps) {
  const cell = Math.max(2, Math.floor(Math.min(AREA_VIEW / map.width, AREA_VIEW / map.height)));
  const mapWidth = map.width * cell;
  const mapHeight = map.height * cell;
  const [sel, setSel] = useState(0);
  const [mode, setMode] = useState<'places' | 'goals'>(initialMode ?? (selectedGoalId ? 'goals' : 'places'));
  const [goalId, setGoalId] = useState<string | null>(initialGoalId ?? selectedGoalId);
  const [showCompleted, setShowCompleted] = useState(false);
  const [trackedId, setTrackedId] = useState<string | null>(selectedGoalId);
  const visibleGoals = goals.filter((entry) => entry.completed === showCompleted);
  const goal = goals.find((entry) => entry.id === goalId);
  const [zoom, setZoom] = useState(1);
  const detailScale = terrainDetailScale(zoom);
  const ref = useTerrain(map, detailScale, mode === 'goals');
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const regionLabels = journalRegionLabels(map);
  const mapCanvasRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const canvas = mapCanvasRef.current;
    if (mode !== 'goals' || !canvas) return;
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
  const place = places[sel];
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(dialogRef, '.nq-amap-list .nq-focus');
  const drag = useRef({ pointerId: -1, x: 0, y: 0, panX: 0, panY: 0, moved: false });
  const view = useRef({ zoom, pan });
  view.current = { zoom, pan };
  const gesture = useRef({
    pointers: new Map<number, { x: number; y: number }>(),
    distance: 0,
    zoom: 1,
    centerX: 0,
    centerY: 0,
    panX: 0,
    panY: 0,
  });

  const clampPan = (next: { x: number; y: number }, atZoom = zoom) => {
    const maxX = Math.max(0, (mapWidth * atZoom - AREA_VIEW) / 2);
    const maxY = Math.max(0, (mapHeight * atZoom - AREA_VIEW) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, next.x)),
      y: Math.max(-maxY, Math.min(maxY, next.y)),
    };
  };
  const zoomAt = (next: number, x: number, y: number) => {
    const current = view.current;
    const level = Math.max(1, Math.min(3, next));
    if (level === current.zoom) return;
    const ratio = level / current.zoom;
    const focused = {
      x: x - AREA_VIEW / 2,
      y: y - AREA_VIEW / 2,
    };
    const nextPan = clampPan(
      {
        x: focused.x - (focused.x - current.pan.x) * ratio,
        y: focused.y - (focused.y - current.pan.y) * ratio,
      },
      level,
    );
    view.current = { zoom: level, pan: nextPan };
    setZoom(level);
    setPan(nextPan);
  };
  // 地方地図の現在県の範囲を、詳細地形の陸地の範囲へ合わせる。
  // 周辺県はこの変換を共有するため、県同士の位置関係を保った暗いシルエットになる。
  const regionRef = useRef<HTMLCanvasElement>(null);
  const region = map.region;
  const focus = region?.focus;
  const land = region?.detail?.land;
  const regionBox =
    region && focus && land
      ? (() => {
          const scaleX = (land[2] - land[0] + 1) / (focus[2] - focus[0] + 1);
          const scaleY = (land[3] - land[1] + 1) / (focus[3] - focus[1] + 1);
          return {
            left: (land[0] - focus[0] * scaleX) * cell,
            top: (land[1] - focus[1] * scaleY) * cell,
            width: region.width * scaleX * cell,
            height: region.height * scaleY * cell,
          };
        })()
      : null;
  useEffect(() => {
    if (regionRef.current && region) drawRegionContext(regionRef.current, region, 4);
  }, [region?.id, region?.here]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLElement>('.nq-amap-list .nq-focus')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [sel]);

  const pick = (k: number) => {
    if (k === sel || !places[k]) return;
    playSfx('move');
    setSel(k);
  };
  const go = () => {
    if (!place) return;
    playSfx('select');
    onGo(place.id);
  };

  const live = useRef({ pick, go, onClose, sel, n: places.length, mode });
  live.current = { pick, go, onClose, sel, n: places.length, mode };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inControl =
        e.target instanceof HTMLElement &&
        e.target.closest('button, input, select, textarea, [contenteditable="true"]');
      if (inControl && (e.key === 'Enter' || e.key === ' ')) return;
      const L = live.current;
      if (
        L.mode === 'goals' &&
        e.key !== 'Escape' &&
        e.key !== 'x' &&
        e.key !== 'X' &&
        e.key !== 'm' &&
        e.key !== 'M'
      )
        return;
      switch (e.key) {
        case 'ArrowUp':
          if (L.n) L.pick((L.sel - 1 + L.n) % L.n);
          break;
        case 'ArrowDown':
          if (L.n) L.pick((L.sel + 1) % L.n);
          break;
        case 'Enter':
        case ' ':
        case 'z':
        case 'Z':
          L.go();
          break;
        case 'Escape':
        case 'x':
        case 'X':
          L.onClose();
          break;
        case 'm':
        case 'M':
          if (!e.repeat) L.onClose();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** 地図をタップ：いちばん近い場所（2 マス以内）をえらぶ。#ui-layer は拡大縮小されているので見た目の大きさで割りもどす */
  const onMapClick = (e: MouseEvent) => {
    if (drag.current.moved) {
      drag.current.moved = false;
      return;
    }
    const el = (e.currentTarget as HTMLElement).querySelector<HTMLElement>('.nq-wmap-canvas');
    if (!el) return;
    const box = el.getBoundingClientRect();
    const x = ((e.clientX - box.left) * el.offsetWidth) / box.width / cell;
    const y = ((e.clientY - box.top) * el.offsetHeight) / box.height / cell;
    if (mode === 'goals') {
      let nearest: AdventureGoal | undefined;
      let distance = 4 ** 2;
      for (const entry of visibleGoals) {
        if (!entry.at) continue;
        const d = (entry.at[0] + 0.5 - x) ** 2 + (entry.at[1] + 0.5 - y) ** 2;
        if (d < distance) {
          nearest = entry;
          distance = d;
        }
      }
      if (nearest) {
        setGoalId(nearest.id);
        playSfx('select');
      }
      return;
    }
    let best = -1;
    let bd = 2.5 ** 2;
    places.forEach((p, k) => {
      if (!p.at) return;
      const d = (p.at[0] + 0.5 - x) ** 2 + (p.at[1] + 0.5 - y) ** 2;
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    if (best >= 0) pick(best);
  };

  const onMapPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const points = gesture.current.pointers;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (points.size === 2) {
      const [a, b] = [...points.values()];
      if (!a || !b) return;
      gesture.current.distance = Math.hypot(a.x - b.x, a.y - b.y);
      gesture.current.zoom = view.current.zoom;
      gesture.current.centerX = (a.x + b.x) / 2;
      gesture.current.centerY = (a.y + b.y) / 2;
      gesture.current.panX = view.current.pan.x;
      gesture.current.panY = view.current.pan.y;
      drag.current.moved = true;
      return;
    }
    drag.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };
  const onMapPointerMove = (e: PointerEvent) => {
    const points = gesture.current.pointers;
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (points.size >= 2) {
      const [a, b] = [...points.values()];
      if (!a || !b || gesture.current.distance <= 0) return;
      const el = e.currentTarget as HTMLElement;
      const box = el.getBoundingClientRect();
      const scaleX = el.offsetWidth / box.width;
      const scaleY = el.offsetHeight / box.height;
      const centerX = (a.x + b.x) / 2;
      const centerY = (a.y + b.y) / 2;
      const level = Math.max(
        1,
        Math.min(3, gesture.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / gesture.current.distance)),
      );
      const nextPan = clampPan(
        {
          x: gesture.current.panX + (centerX - gesture.current.centerX) * scaleX,
          y: gesture.current.panY + (centerY - gesture.current.centerY) * scaleY,
        },
        level,
      );
      view.current = { zoom: level, pan: nextPan };
      setZoom(level);
      setPan(nextPan);
      drag.current.moved = true;
      return;
    }
    const start = drag.current;
    if (start.pointerId !== e.pointerId) return;
    const el = e.currentTarget as HTMLElement;
    const box = el.getBoundingClientRect();
    const scaleX = el.offsetWidth / box.width;
    const scaleY = el.offsetHeight / box.height;
    const dx = (e.clientX - start.x) * scaleX;
    const dy = (e.clientY - start.y) * scaleY;
    if (Math.abs(dx) + Math.abs(dy) > 4) start.moved = true;
    setPan(clampPan({ x: start.panX + dx, y: start.panY + dy }));
  };
  const onMapPointerUp = (e: PointerEvent) => {
    const points = gesture.current.pointers;
    points.delete(e.pointerId);
    if (points.size === 1) {
      const [pointerId, point] = [...points.entries()][0] ?? [];
      if (pointerId !== undefined && point) {
        drag.current = {
          pointerId,
          x: point.x,
          y: point.y,
          panX: view.current.pan.x,
          panY: view.current.pan.y,
          moved: true,
        };
      }
      return;
    }
    if (drag.current.pointerId === e.pointerId || points.size === 0) drag.current.pointerId = -1;
  };
  const onMapWheel = (e: WheelEvent) => {
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    const box = el.getBoundingClientRect();
    const scaleX = el.offsetWidth / box.width;
    const scaleY = el.offsetHeight / box.height;
    const isPinch = e.ctrlKey || e.metaKey;
    const isMouseWheel = !isPinch && Math.abs(e.deltaX) < 1 && Math.abs(e.deltaY) >= 50;
    if (isPinch || isMouseWheel) {
      const amount = isPinch ? -e.deltaY * 0.005 : e.deltaY < 0 ? 0.5 : -0.5;
      zoomAt(view.current.zoom + amount, (e.clientX - box.left) * scaleX, (e.clientY - box.top) * scaleY);
      return;
    }
    const nextPan = clampPan({
      x: view.current.pan.x - e.deltaX * scaleX,
      y: view.current.pan.y - e.deltaY * scaleY,
    });
    view.current = { zoom: view.current.zoom, pan: nextPan };
    setPan(nextPan);
    drag.current.moved = true;
  };

  return (
    <div
      ref={dialogRef}
      class="nq-wmap"
      role="dialog"
      aria-modal="true"
      aria-label={displayText(title)}
      onClick={onClose}
    >
      <div
        class={`nq-win nq-wmap-box nq-area-layout ${mode === 'goals' ? 'nq-journal-layout' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="nq-wmap-left">
          <div class="nq-wmap-region">
            <RubyLabel text={title} class="nq-wmap-rname" />
          </div>
          <div
            class={`nq-wmap-view nq-amap-view ${zoom > 1 ? 'nq-amap-pannable' : ''}`}
            onPointerDown={onMapPointerDown}
            onPointerMove={onMapPointerMove}
            onPointerUp={onMapPointerUp}
            onPointerCancel={onMapPointerUp}
            onWheel={onMapWheel}
            onClick={onMapClick}
          >
            <div
              class="nq-wmap-canvas"
              ref={mapCanvasRef}
              style={{
                width: mapWidth,
                height: mapHeight,
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                '--nq-amap-marker-scale': 1 / zoom,
              }}
            >
              {regionBox && <canvas ref={regionRef} class="nq-amap-region-context" style={regionBox} />}
              <canvas ref={ref} class="nq-amap-terrain" data-detail-scale={detailScale} />
              {mode === 'places' &&
                map.marks.map((m, i) => (
                  <span
                    key={i}
                    class="nq-amap-pin"
                    style={cellCenter(m.x, m.y, cell)}
                    role="img"
                    aria-label={areaMarkAccessibleLabel(m)}
                    title={areaMarkAccessibleLabel(m)}
                    data-kind={m.kind}
                    data-state={m.open === undefined ? undefined : m.open ? 'open' : 'closed'}
                  >
                    <MarkIcon kind={m.kind} open={m.open} />
                  </span>
                ))}
              {mode === 'places' && place?.at && (
                <span class="nq-amap-sel" style={cellCenter(place.at[0], place.at[1], cell)} />
              )}
              {mode === 'goals' &&
                regionLabels.map((entry) => (
                  <span
                    class="nq-journal-region-label"
                    key={entry.name}
                    style={cellCenter(entry.x, entry.y, cell)}
                  >
                    <RubyLabel text={entry.name} />
                  </span>
                ))}
              {mode === 'goals' &&
                visibleGoals.map(
                  (entry) =>
                    entry.at && (
                      <span
                        key={entry.id}
                        class={`nq-journal-map-dot ${entry.id === goalId ? 'is-selected' : ''}`}
                        role="img"
                        aria-label={displayText(entry.title)}
                        style={cellCenter(entry.at[0], entry.at[1], cell)}
                      />
                    ),
                )}
              {map.hero && (
                <span
                  class={`nq-wmap-pin nq-wmap-hero${mode === 'goals' ? ' nq-journal-map-here' : ''}`}
                  style={cellCenter(map.hero[0], map.hero[1], cell)}
                  role="img"
                  aria-label={t('field.journalCurrentLocation')}
                >
                  <img class="nq-wmap-hero-art" src={heroArt} alt="" aria-hidden="true" />
                </span>
              )}
            </div>
          </div>
          {zoom > 1 && <span class="nq-amap-pan-hint">{t('field.areaMapPanHint')}</span>}
          {mode === 'places' && (
            <button type="button" class="nq-opt nq-amap-world" onClick={onWorldMap}>
              <PixelIcon name="map" scale={2} />
              {worldLabel}
            </button>
          )}
        </div>

        <div class="nq-wmap-right">
          <div class="nq-wmap-head">
            <span class="nq-wmap-title">
              <PixelIcon name="warp" scale={3} />
              {mode === 'places' ? t('field.places') : t('field.journalTitle')}
            </span>
            <button type="button" class="nq-back" onClick={onClose}>
              × {t('ui.close')}
            </button>
          </div>
          <div class="nq-amap-tabs" role="group" aria-label={t('field.journalSections')}>
            <button
              type="button"
              class="nq-opt"
              aria-pressed={mode === 'places'}
              onClick={() => setMode('places')}
            >
              {t('field.journalPlacesTab')}
            </button>
            <button
              type="button"
              class="nq-opt"
              aria-pressed={mode === 'goals'}
              onClick={() => setMode('goals')}
            >
              {t('field.journalGoalsTab')}
            </button>
          </div>
          <div class="nq-wmap-info">
            {mode === 'goals' ? (
              <>
                <label class="nq-journal-filter">
                  <span>{t('field.journalGoalsTab')}</span>
                  <select
                    value={showCompleted ? 'done' : 'active'}
                    onChange={(e) => {
                      setShowCompleted(e.currentTarget.value === 'done');
                      setGoalId(null);
                    }}
                  >
                    <option value="active">{t('field.journalActive')}</option>
                    <option value="done">{t('field.journalCompleted')}</option>
                  </select>
                </label>
                <AdventureJournal
                  goals={visibleGoals}
                  selected={goalId}
                  onSelect={(id) => {
                    setGoalId(id);
                    playSfx('select');
                  }}
                />
              </>
            ) : places.length ? (
              <ul class="nq-amap-list">
                {places.map((p, k) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      class={`nq-opt ${k === sel ? 'nq-focus' : ''}`}
                      aria-pressed={k === sel}
                      onPointerEnter={() => pick(k)}
                      onClick={() => (k === sel ? go() : pick(k))}
                    >
                      <span class="nq-amap-cur">{k === sel && <span class="nq-heart">♥</span>}</span>
                      <PixelIcon name={p.icon} scale={2} />
                      <RubyLabel text={p.name} class="nq-opt-name" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div id="nq-amap-warp-unavailable" class="nq-amap-empty" role="status">
                <span class="nq-amap-empty-icon" aria-hidden="true">
                  <PixelIcon name="warp" scale={4} />
                </span>
                <p>{t('field.placesEmpty')}</p>
              </div>
            )}
          </div>
          <div class="nq-wmap-foot">
            {mode === 'goals' ? (
              <div class="nq-journal-detail" role="status">
                {goal ? (
                  <>
                    {!goal.completed && (
                      <button
                        type="button"
                        class="nq-journal-track"
                        aria-pressed={trackedId === goal.id}
                        onClick={() => {
                          setTrackedId(goal.id);
                          onSelectGoal?.(goal.id);
                          playSfx('select');
                        }}
                      >
                        {t(trackedId === goal.id ? 'field.journalTracking' : 'field.journalTrack')}
                      </button>
                    )}
                    <strong>
                      <RubyLabel text={goal.title} />
                    </strong>
                    <p>
                      <RubyLabel text={goal.detail} />
                    </p>
                    <small>{t(goal.at ? 'field.journalMarked' : 'field.journalNoLocation')}</small>
                  </>
                ) : (
                  <span>{t('field.journalPick')}</span>
                )}
              </div>
            ) : place ? (
              <button type="button" class="nq-opt nq-wmap-go" onClick={go}>
                <PixelIcon name="warp" scale={3} />
                <RubyLabel text={t('field.placeGo')} />
              </button>
            ) : (
              <span class="nq-wmap-next" aria-describedby="nq-amap-warp-unavailable">
                <PixelIcon name="star" scale={2} />
                <RubyLabel text={t('field.placeGoUnavailable')} />
              </span>
            )}
            {mode === 'places' && <span class="nq-wmap-keys">{t('field.areaMapKeys')}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
