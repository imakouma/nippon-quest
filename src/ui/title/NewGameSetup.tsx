import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { NewGameOptions } from '../../core/state/newGame';
import { UNNAMED_HERO } from '../../core/state/newGame';
import { HERO_HAIR_STYLES, HERO_EYE_STYLES } from '../../rendering/characters';
import { HERO_FACE_SHAPES } from '../../rendering/heroHighDetail';
import { HARU_APPEARANCE, HARU_BODY_TYPE_COUNT } from '../../shared/haruAppearance';
import { PALETTES, STEPS } from '../appearanceOptions';
import { HaruPreview } from '../HaruPreview';
import { t } from '../i18n';
import { useModalFocus } from '../useModalFocus';
import './title.css';

type Appearance = NonNullable<NewGameOptions['appearance']>;
type LookPart = keyof Appearance;
type ShapePart = keyof typeof SHAPES;

const SHAPES = {
  bodyType: HARU_BODY_TYPE_COUNT,
  hairStyle: HERO_HAIR_STYLES,
  eyes: HERO_EYE_STYLES,
  faceShape: HERO_FACE_SHAPES,
} as const;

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
  // Load the stage code during setup. Only the cutscene creates a WebGL context or reports failure.
  useEffect(() => {
    void import('../../rendering/storyStage').catch(() => undefined);
  }, []);

  useLayoutEffect(() => {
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
          />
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
                  {Array.from({ length: colors?.length ?? SHAPES[shape!] }, (_, value) => (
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
                      {shape && thumbnails[shape][value] && <img src={thumbnails[shape][value]} alt="" />}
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
