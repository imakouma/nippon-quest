import { CollectionPicture } from './CollectionPicture';
import { portrait } from '../../rendering/collection/portrait';
import { motifScene } from '../../rendering/motifArt';
import type { GameState } from '../../core/state/schema';
/**
 * フィールドの DOM 部品：地図ボタン（HUD）、移動したときの場所の名前、名所のカットイン。
 * ロジックは持たない。Overworld シーンが props を渡して render する。
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { michiruArtUrl } from '../../rendering/actorPortraits';
import { t } from '../i18n';
import { GameIcon } from '../GameIcon';
import { MenuIcon } from '../MenuIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { ContextActionButton, type ContextActionView } from './ContextActionButton';
import { RegionMiniMap, type RegionMiniView } from './RegionMiniMap';
import { VirtualStick, type VirtualStickDirection } from './VirtualStick';
import { DirectionPad } from './DirectionPad';
import { watchFieldControls } from './fieldHudLayout';
import './field.css';

export interface FieldHudProps {
  /** 左上の小さな地図（いまいる地方。行ったことのある県だけ はっきり）。タップで県の大きな地図 */
  map: RegionMiniView | null;
  mapName: string;
  mapAreaName?: string;
  mapLabel: string;
  onAreaMap: () => void;
  onJournal: (label: string) => void;
  /** メニュー（ずかん・どうぐ・そうび）を ひらく */
  menuLabel: string;
  onMenu: () => void;
  onMove: (direction: VirtualStickDirection | null, singleStep?: boolean) => void;
  movementControl?: 'stick' | 'dpad';
  touchLayout?: GameState['settings']['touchLayout'];
  /** Scene が一度だけ解決した、キーボード操作と共通のアクション。 */
  action?: ContextActionView | null;
  guidance?: {
    direction:
      'up' | 'upRight' | 'right' | 'downRight' | 'down' | 'downLeft' | 'left' | 'upLeft' | 'map' | 'none';
    label: string;
    marker?: { x: number; y: number; angle: number };
  } | null;
  showDirection?: boolean;
  /** 開発者モード（ぜんぶの 場所へ ワープ）。ローカル開発環境だけボタンを出す */
  dev?: { label: string; on: boolean; onToggle: () => void };
}

export function FieldHud({
  map,
  mapName,
  mapAreaName,
  mapLabel,
  onAreaMap,
  onJournal,
  menuLabel,
  onMenu,
  onMove,
  movementControl = 'stick',
  touchLayout,
  action = null,
  guidance = null,
  showDirection = false,
  dev,
}: FieldHudProps) {
  const onStep = (direction: VirtualStickDirection | null) => onMove(direction, true);
  const hud = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (hud.current) return watchFieldControls(hud.current);
  }, [
    movementControl,
    touchLayout?.x,
    touchLayout?.y,
    touchLayout?.size,
    action?.kind,
    !!map,
    showDirection,
    guidance?.direction,
    guidance?.marker?.x,
    guidance?.marker?.y,
  ]);
  return (
    <div
      ref={hud}
      class="nq-fhud"
      onKeyDown={(event) => {
        const button = event.target;
        if (event.key.toLowerCase() !== 'z' || !(button instanceof HTMLButtonElement)) return;
        if (!button.matches('button[aria-keyshortcuts~="Z"]')) return;
        event.preventDefault();
        if (!event.repeat) button.click();
      }}
      style={
        touchLayout
          ? {
              '--touch-x': `${touchLayout.x}%`,
              '--touch-y': `${touchLayout.y}%`,
              '--touch-size': `${(144 * touchLayout.size) / 100}px`,
              '--touch-opacity': touchLayout.opacity / 100,
            }
          : undefined
      }
    >
      {movementControl === 'dpad' ? (
        <DirectionPad onDirection={onMove} onStep={onStep} />
      ) : (
        <VirtualStick label={t('field.moveStick')} onDirection={onMove} onStep={onStep} />
      )}
      {map && (
        <div class="nq-fhud-map">
          <RegionMiniMap
            region={map}
            label={mapLabel}
            displayLabel={mapName}
            areaName={mapAreaName}
            onOpen={onAreaMap}
          />
          {guidance && (
            <button
              type="button"
              class="nq-quest-objective"
              aria-keyshortcuts="Z"
              onClick={() => onJournal(guidance.label)}
              aria-label={displayText(t('field.journalOpenGoal', { goal: guidance.label }))}
            >
              <img class="nq-objective-face" src={michiruArtUrl()} alt="" />
              <span class="nq-objective-text">
                <RubyLabel text={guidance.label} />
              </span>
            </button>
          )}
        </div>
      )}
      <div class="nq-fhud-right">
        {dev && (
          <button
            type="button"
            class={`nq-win nq-fhud-btn nq-fhud-dev ${dev.on ? 'nq-fhud-dev-on' : ''}`}
            aria-pressed={dev.on}
            onClick={dev.onToggle}
          >
            <MenuIcon name="warp" size={24} />
            {dev.label}
          </button>
        )}
        <button
          type="button"
          class="nq-win nq-fhud-btn"
          aria-keyshortcuts="I Z"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            onMenu();
          }}
        >
          <MenuIcon name="menu" size={24} />
          {menuLabel}
        </button>
        {/* にほんちずは 左上の地図（ひらいた地図の「にほんちず」ボタン）から */}
      </div>
      {guidance && showDirection && guidance.direction !== 'none' && (
        <div
          class={`nq-quest-direction nq-quest-direction-${guidance.direction}`}
          aria-hidden="true"
          style={
            guidance.marker ? { left: `${guidance.marker.x}px`, top: `${guidance.marker.y}px` } : undefined
          }
        >
          <img class="nq-quest-face" src={michiruArtUrl()} alt="" />
          <svg
            class="nq-quest-arrow"
            viewBox="0 0 24 36"
            style={{ transform: `rotate(${guidance.marker?.angle ?? -90}deg)` }}
          >
            <path d="M12 2 22 14H16V34H8V14H2Z" />
          </svg>
        </div>
      )}
      <ContextActionButton action={action} />
    </div>
  );
}

function useOnce(fn: () => void): () => void {
  const done = useRef(false);
  return () => {
    if (done.current) return;
    done.current = true;
    fn();
  };
}

/** 場所を移動したとき、画面のまん中に「どこに来たか」（場所の名前と、フィールド・まち などの種類）を出す */
export function AreaTitle({ name, sub, onDone }: { name: string; sub: string; onDone: () => void }) {
  const done = useOnce(onDone);
  useEffect(() => {
    const id = setTimeout(done, 2600);
    return () => clearTimeout(id);
  }, []);
  return (
    <div
      class="nq-atitle"
      role="status"
      aria-label={`${displayText(name)} ${displayText(sub)}`}
      aria-live="polite"
      aria-atomic="true"
    >
      <div class="nq-win nq-atitle-box">
        <RubyLabel text={name} class="nq-atitle-name" />
        <RubyLabel text={sub} class="nq-atitle-sub" />
      </div>
    </div>
  );
}

export interface LandmarkCutinProps {
  title: string;
  name: string;
  kind: string;
  kindLabel: string;
  /** 発見時の3Dモデル。名所のみフィールド模型を遅延読込 */
  motifId?: string;
  image?: string;
  /** 絵が無いときのアイコン（省略時は名所の種類 motif-<kind>。宝箱の中身は chest） */
  icon?: string;
  onDone: () => void;
}

/** 名所・特産品・宝箱の中身を見つけたときのカットイン（タップで早送り） */
export function LandmarkCutin({
  title,
  name,
  kind,
  kindLabel,
  image,
  motifId,
  icon,
  onDone,
}: LandmarkCutinProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [picture, setPicture] = useState(image);
  const [loaded, setLoaded] = useState(false);
  const done = useOnce(onDone);
  const announcement = [title, name, kindLabel].map(displayText).join(' ');
  useEffect(() => {
    buttonRef.current?.focus({ preventScroll: true });
    if (image) return;
    if (!motifId || !motifScene({ id: motifId })) {
      setLoaded(true);
      return;
    }
    let current = true;
    void import('../../rendering/motifArt/discovery')
      .then(({ motifModel }) => {
        if (!current) return;
        const src = portrait('site:' + motifId, () => motifModel(motifId), 224, -0.31, 0.41);
        if (src) setPicture(src);
        else setLoaded(true);
      })
      .catch(() => {
        if (current) setLoaded(true);
      });
    return () => {
      current = false;
    };
  }, [image, motifId]);
  useEffect(() => {
    // Give the model its full viewing time. A stalled import must not block play.
    const id = setTimeout(done, loaded ? 2200 : 8000);
    return () => clearTimeout(id);
  }, [loaded]);
  return (
    <button
      ref={buttonRef}
      type="button"
      class="nq-cutin"
      onKeyDown={(event) => {
        if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
      }}
      aria-label={`${announcement} ${t('ui.dismissCutin')}`}
      aria-live="polite"
      aria-atomic="true"
      onClick={done}
    >
      <div class="nq-cutin-band">
        <div class="nq-win nq-cutin-card">
          <div class="nq-cutin-pic">
            {picture ? (
              <CollectionPicture
                src={picture}
                onLoad={() => setLoaded(true)}
                onError={() => {
                  setPicture(undefined);
                  setLoaded(true);
                }}
              />
            ) : (
              <GameIcon name={icon ?? `motif-${kind}`} scale={9} />
            )}
          </div>
          <div class="nq-cutin-text">
            <span class="nq-cutin-title">
              <MenuIcon name="star" size={24} />
              {title}
            </span>
            <RubyLabel text={name} class="nq-cutin-name" />
            <span class="nq-cutin-kind">{kindLabel}</span>
          </div>
        </div>
      </div>
    </button>
  );
}
