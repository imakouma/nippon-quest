import { useEffect, useRef, useState } from 'preact/hooks';
import type { NewGameOptions } from '../../core/state/newGame';
import { UNNAMED_HERO } from '../../core/state/newGame';
import { HERO_HAIR_STYLES, HERO_EYE_STYLES, heroLook, walkFrame } from '../../rendering/characters';
import {
  HERO_DETAIL_H,
  HERO_DETAIL_W,
  HERO_FACE_SHAPES,
  heroDetailSheet,
  heroHeadOffset,
} from '../../rendering/heroHighDetail';
import { HARU_APPEARANCE, HARU_BODY_TYPE_COUNT } from '../../shared/haruAppearance';
import { PALETTES, STEPS } from '../appearanceOptions';
import { HaruPreview } from '../HaruPreview';
import { t } from '../i18n';
import { useModalFocus } from '../useModalFocus';
import './title.css';

type Appearance = NonNullable<NewGameOptions['appearance']>;
type LookPart = keyof Appearance;
type ShapePart = keyof typeof SHAPES;

// The walking sheet reserves headroom above the sprite that the setup portrait can omit.
const PORTRAIT_TOP = 28;

const SHAPES = {
  bodyType: {
    count: HARU_BODY_TYPE_COUNT,
    crop: [0, PORTRAIT_TOP, HERO_DETAIL_W, HERO_DETAIL_H - PORTRAIT_TOP],
  },
  hairStyle: { count: HERO_HAIR_STYLES, crop: [16, 36, 64, 43] },
  eyes: { count: HERO_EYE_STYLES, crop: [32, 65, 34, 17] },
  faceShape: { count: HERO_FACE_SHAPES, crop: [23, 55, 52, 34] },
} as const;

function AvatarPreview({ appearance, part }: { appearance: Appearance; part?: ShapePart }) {
  const [x, top, width, height] = SHAPES[part ?? 'bodyType'].crop;
  const y = top + (part && part !== 'bodyType' ? heroHeadOffset(appearance.bodyType) : 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const sheet = heroDetailSheet(heroLook(appearance));
    const frame = walkFrame('down', 1);
    context.clearRect(0, 0, width, height);
    context.imageSmoothingEnabled = false;
    context.drawImage(
      sheet,
      (frame % 3) * HERO_DETAIL_W + x,
      Math.floor(frame / 3) * HERO_DETAIL_H + y,
      width,
      height,
      0,
      0,
      width,
      height,
    );
  }, [appearance, x, y, width, height]);

  return (
    <canvas
      ref={canvasRef}
      class={part ? 'nq-shape-preview' : 'nq-avatar-preview'}
      width={width}
      height={height}
      aria-hidden={Boolean(part) || undefined}
      role="img"
      aria-label={t('newGame.lookPreview')}
    />
  );
}

export function NewGameSetup({
  onCancel,
  onStart,
}: {
  onCancel: () => void;
  onStart: (options: NewGameOptions) => void;
}) {
  const [appearance, setAppearance] = useState<Appearance>({ ...HARU_APPEARANCE, bodyType: 0 });
  const [bodies, setBodies] = useState<string[]>([]);
  const [cuts, setCuts] = useState<string[]>([]);
  const [eyes, setEyes] = useState<string[]>([]);
  const [faces, setFaces] = useState<string[]>([]);
  const thumbnails = { bodyType: bodies, hairStyle: cuts, eyes, faceShape: faces };
  const bodyNames = t('newGame.bodyTypeNames').split(',');
  const [step, setStep] = useState(0);
  const active = STEPS[step]!;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const move = (offset: number) => {
    setStep(step + offset);
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  const dialogRef = useRef<HTMLFormElement>(null);
  useModalFocus(dialogRef);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const choose = (part: LookPart, value: number) =>
    setAppearance((current) => ((current[part] ?? 0) === value ? current : { ...current, [part]: value }));

  const submit = (event: Event) => {
    event.preventDefault();
    onStart({ name: UNNAMED_HERO, grade: 1, appearance });
  };

  return (
    <form
      ref={dialogRef}
      class="nq-win nq-new-game"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nq-new-game-title"
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key !== 'z' && event.key !== 'Z') return;
        const button = event.target;
        if (!(button instanceof HTMLButtonElement) || button.disabled) return;
        event.preventDefault();
        if (!event.repeat) button.click();
      }}
    >
      <h2 id="nq-new-game-title">{t('newGame.title')}</h2>
      <section class="nq-new-game-look">
        <div class="nq-look-preview">
          <HaruPreview
            appearance={appearance}
            onBodies={active.label === 'body' ? setBodies : undefined}
            onCuts={active.label === 'hair' ? setCuts : undefined}
            onEyes={active.label === 'eyes' ? setEyes : undefined}
            onFaces={active.label === 'face' ? setFaces : undefined}
          >
            <AvatarPreview appearance={appearance} />
          </HaruPreview>
        </div>
        <div class="nq-look-controls">
          <h3 ref={headingRef} tabIndex={-1}>
            {t('newGame.step', {
              current: step + 1,
              total: STEPS.length,
              label: t(`newGame.${active.label}`),
            })}
          </h3>
          {active.parts.map((part) => {
            const label = t(`newGame.${part === 'eyes' ? 'eyeShape' : part}`);
            const colors = part in PALETTES ? PALETTES[part as keyof typeof PALETTES] : undefined;
            const shape = colors ? undefined : (part as ShapePart);
            return (
              <div class="nq-step-options" data-part={part} key={part}>
                <span>{label}</span>
                <div class={shape ? 'nq-step-shapes' : 'nq-step-colors'}>
                  {Array.from({ length: colors?.length ?? SHAPES[shape!].count }, (_, value) => (
                    <button
                      type="button"
                      key={value}
                      style={colors ? { backgroundColor: colors[value] } : undefined}
                      aria-label={
                        part === 'bodyType'
                          ? label + '：' + bodyNames[value]
                          : t('newGame.option', { part: label, n: value + 1 })
                      }
                      aria-pressed={(appearance[part] ?? 0) === value}
                      onClick={() => choose(part, value)}
                    >
                      {shape && thumbnails[shape][value] ? (
                        <img src={thumbnails[shape][value]} alt="" />
                      ) : (
                        shape && <AvatarPreview appearance={{ ...appearance, [part]: value }} part={shape} />
                      )}
                      {part === 'bodyType' && <span>{bodyNames[value]}</span>}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          <nav class="nq-step-navigation" aria-label={t('newGame.look')}>
            <button type="button" disabled={step === 0} onClick={() => move(-1)}>
              {t('newGame.stepBack')}
            </button>
            <button type="button" disabled={step === STEPS.length - 1} onClick={() => move(1)}>
              {t('newGame.stepNext')}
            </button>
          </nav>
        </div>
      </section>

      <div class="nq-new-game-actions">
        <button type="button" onClick={onCancel}>
          {t('ui.back')}
        </button>
        <button type="submit">{t('ui.start')}</button>
      </div>
    </form>
  );
}
