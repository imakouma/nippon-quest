import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { equippedAppearance } from '../../core/progression/bag';
import type { GameState } from '../../core/state/schema';
import { t } from '../i18n';
import { displayText } from '../ruby';
import { RubyLabel } from '../RubyLabel';
import { PixelIcon } from '../PixelIcon';
import { useModalFocus } from '../useModalFocus';
import { MenuCategoryIcon } from './MenuCategoryIcon';
import { DirectionPad } from './DirectionPad';
import { VirtualStick, type VirtualStickDirection } from './VirtualStick';
import { SettingsPracticeField } from './SettingsPracticeField';

type Settings = GameState['settings'];
const idleLayout = { x: 0, y: 100, size: 100, opacity: 42 };

export function SettingsOverlay({
  game,
  onChange,
  onParent,
  onClose,
}: {
  game: GameState;
  onChange: (settings: Partial<Settings>) => void;
  onParent: () => void;
  onClose: () => void;
}) {
  // 設定中は装備が変わらない。パッドの調整ごとに練習用のWebGLを破棄しない。
  const [appearance] = useState(() => equippedAppearance(game));
  const [page, setPage] = useState<'controls' | 'sound'>();
  const lastPage = useRef<'controls' | 'sound'>('controls');
  const [playing, setPlaying] = useState(false);
  const direction = useRef<VirtualStickDirection | null>(null);
  const stepDirection = useRef<VirtualStickDirection | null>(null);
  const setDirection = (next: VirtualStickDirection | null) => {
    direction.current = next;
  };
  const pointer = useRef<number>();
  const resetPracticeInput = () => {
    pointer.current = undefined;
    direction.current = null;
    stepDirection.current = null;
  };
  const dialogRef = useRef<HTMLElement>(null);
  // 画面の切り替え時に選択を確定し、後から操作中のスライダーから奪わない。
  useModalFocus(dialogRef, ':scope', true, { preserveFocusedChild: true });
  useLayoutEffect(() => {
    const target = page ? '.nq-settings-back' : `[data-settings-page="${lastPage.current}"]`;
    dialogRef.current?.querySelector<HTMLElement>(target)?.focus();
  }, [page]);
  const back = () => {
    resetPracticeInput();
    setPlaying(false);
    if (page) {
      lastPage.current = page;
      setPage(undefined);
    } else onClose();
  };
  const control = game.settings.movementControl ?? 'stick';
  const defaults = { ...idleLayout, opacity: control === 'stick' ? 42 : 100 };
  const layout = game.settings.touchLayout ?? defaults;
  const updateLayout = (key: keyof typeof layout, value: number) =>
    onChange({
      touchLayout: { ...layout, [key]: value },
    });
  const movePad = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const percent = (offset: number, length: number) =>
      Math.round(Math.min(1, Math.max(0, offset / length)) * 100);
    const x = percent(event.clientX - bounds.left, bounds.width);
    const y = percent(event.clientY - bounds.top, bounds.height);
    if (x === layout.x && y === layout.y) return;
    onChange({ touchLayout: { ...layout, x, y } });
  };
  return (
    <div class="nq-wmap">
      <section
        ref={dialogRef}
        class="nq-win nq-wmap-box nq-menu-box nq-settings-box"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-label={displayText(t('field.settingsMenu'))}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            if (!event.repeat) back();
            return;
          }
          if (event.key !== 'z' && event.key !== 'Z') return;
          const button = event.target;
          if (!(button instanceof HTMLButtonElement) || button.disabled) return;
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) button.click();
        }}
      >
        <header class="nq-menu-head">
          <h2 class="nq-menu-title">
            <RubyLabel
              text={t(
                page === 'controls'
                  ? 'field.settingsControls'
                  : page === 'sound'
                    ? 'field.settingsSound'
                    : 'field.settingsMenu',
              )}
            />
          </h2>
          <button type="button" class="nq-back nq-menu-back nq-settings-back" onClick={back}>
            ← <RubyLabel text={t('ui.back')} />
          </button>
        </header>
        {!page && (
          <div class="nq-menu-home nq-settings-cards">
            <button
              type="button"
              class="nq-menu-card nq-settings-card"
              data-settings-page="controls"
              onClick={() => setPage('controls')}
            >
              <span class="nq-menu-card-icon">
                <span class="nq-settings-cross" aria-hidden="true" />
              </span>
              <span class="nq-menu-card-label">
                <RubyLabel text={t('field.settingsControls')} />
              </span>
            </button>
            <button
              type="button"
              class="nq-menu-card nq-settings-card nq-menu-card-monsters"
              data-settings-page="sound"
              onClick={() => setPage('sound')}
            >
              <span class="nq-menu-card-icon">
                <PixelIcon name="speaker" scale={5} />
              </span>
              <span class="nq-menu-card-label">
                <RubyLabel text={t('field.settingsSound')} />
              </span>
            </button>
            <button type="button" class="nq-menu-card nq-settings-card" onClick={onParent}>
              <span class="nq-menu-card-icon">
                <MenuCategoryIcon name="parent" />
              </span>
              <RubyLabel text={t('menu.parent')} class="nq-menu-card-label" />
            </button>
          </div>
        )}
        {page === 'sound' && (
          <div class="nq-settings-options">
            {(['bgmVolume', 'seVolume'] as const).map((key) => (
              <label class="nq-settings-row" key={key}>
                <RubyLabel text={t(key === 'bgmVolume' ? 'parent.bgm' : 'parent.se')} />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={game.settings[key]}
                  onInput={(event) => onChange({ [key]: Number(event.currentTarget.value) })}
                />
                <output>{Math.round(game.settings[key] * 100)}%</output>
              </label>
            ))}
          </div>
        )}
        {page === 'controls' && (
          <div class="nq-settings-controls">
            <div class="nq-settings-practice">
              <div
                class="nq-settings-preview"
                onPointerDown={(event) => {
                  if (playing || !event.isPrimary || event.button !== 0) return;
                  pointer.current = event.pointerId;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  movePad(event);
                }}
                onPointerMove={(event) => {
                  if (!playing && event.pointerId === pointer.current) movePad(event);
                }}
                onLostPointerCapture={() => {
                  pointer.current = undefined;
                }}
                style={{
                  '--touch-x': `${layout.x}%`,
                  '--touch-y': `${layout.y}%`,
                  '--touch-size': `${(15 * layout.size) / 100}cqw`,
                  '--touch-opacity': layout.opacity / 100,
                }}
              >
                <SettingsPracticeField
                  appearance={appearance}
                  direction={direction}
                  stepDirection={stepDirection}
                />
                <div inert={!playing}>
                  {control === 'stick' ? (
                    <VirtualStick label={t('field.moveStick')} onDirection={setDirection} />
                  ) : (
                    <DirectionPad
                      onDirection={setDirection}
                      onStep={(next) => {
                        stepDirection.current = next;
                      }}
                    />
                  )}
                </div>
              </div>
              <button
                type="button"
                class="nq-back"
                aria-pressed={playing}
                onClick={() => {
                  resetPracticeInput();
                  setPlaying(!playing);
                }}
              >
                <RubyLabel text={t(playing ? 'field.settingsPlacePad' : 'field.settingsTryWalking')} />
              </button>
            </div>
            <div class="nq-settings-options">
              <div class="nq-settings-pick">
                {(['stick', 'dpad'] as const).map((mode) => (
                  <button
                    type="button"
                    class="nq-back"
                    key={mode}
                    aria-pressed={control === mode}
                    onClick={() => {
                      resetPracticeInput();
                      onChange({ movementControl: mode });
                    }}
                  >
                    <RubyLabel text={t(mode === 'stick' ? 'field.settingsStick' : 'field.settingsDpad')} />
                  </button>
                ))}
              </div>
              {(
                [
                  ['x', 'field.settingsHorizontal', 0, 100],
                  ['y', 'field.settingsVertical', 0, 100],
                  ['size', 'field.settingsSize', 70, 150],
                  ['opacity', 'field.settingsOpacity', 2, 100],
                ] as const
              ).map(([key, label, min, max]) => (
                <label class="nq-settings-row" key={key}>
                  <RubyLabel text={t(label)} />
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={layout[key]}
                    onInput={(event) => updateLayout(key, Number(event.currentTarget.value))}
                  />
                  <output>{layout[key]}%</output>
                </label>
              ))}
              <div class="nq-settings-pick">
                <select
                  aria-label={displayText(t('field.movementSettings'))}
                  value={game.settings.movementKeys ?? 'both'}
                  onChange={(event) =>
                    onChange({ movementKeys: event.currentTarget.value as Settings['movementKeys'] })
                  }
                >
                  <option value="both">{displayText(t('field.movementBoth'))}</option>
                  <option value="arrows">{displayText(t('field.movementArrows'))}</option>
                  <option value="wasd">{displayText(t('field.movementWasd'))}</option>
                </select>
                <button type="button" class="nq-back" onClick={() => onChange({ touchLayout: undefined })}>
                  <RubyLabel text={t('field.settingsReset')} />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
