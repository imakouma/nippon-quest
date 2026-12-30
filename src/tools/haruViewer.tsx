import { render } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { setDictionary } from '../ui/i18n';
import ja, { field, newGame, haruViewer as labels } from '../../content/i18n/ja.json';
import type { Shape } from '../rendering/aomoriAvatar/portrait';
import { BARBER_HAIR, HERO_HAIR_STYLES, type HeroAppearance } from '../rendering/characters';
import { HARU_APPEARANCE } from '../shared/haruAppearance';
import { PALETTES, STEPS } from '../ui/appearanceOptions';
import { stripRuby } from '../ui/ruby';
import { HARU_SAMPLE_OUTFIT } from '../shared/haruEquipmentPreview';
import { HaruWardrobe } from './haruWardrobe';
import { walkPreview } from './haruStage';
import './haruViewer.css';

setDictionary(ja);
const barber = new URLSearchParams(location.search).get('barber') === '1';
const wardrobe = !barber && new URLSearchParams(location.search).get('equipment') === '1';
const steps = barber ? STEPS.filter(({ label }) => label === 'hair') : STEPS;
const parts = {
  bodyType: [newGame.bodyType, newGame.bodyTypeNames],
  hairStyle: [field.lookHairStyle, field.lookHairStyleNames],
  hair: [field.lookHair, field.lookHairNames],
  eyes: [field.lookEyes, field.lookEyesNames],
  eyeColor: [field.lookEyeColor, field.lookEyeColorNames],
  faceShape: [field.lookFaceShape, field.lookFaceShapeNames],
  skin: [field.lookSkin, field.lookSkinNames],
  cloth: [field.lookCloth, field.lookClothNames],
} as const;

function HaruViewer() {
  const [appearance, setAppearance] = useState<HeroAppearance>(
    wardrobe ? { ...HARU_APPEARANCE, equipment: HARU_SAMPLE_OUTFIT } : HARU_APPEARANCE,
  );
  const [images, setImages] = useState<Partial<Record<Shape, string[]>>>({});
  const [step, setStep] = useState(0);
  const [angle, setAngle] = useState<number | null>(0);
  const [walking, setWalking] = useState(false);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof walkPreview>>();
  useLayoutEffect(() => {
    try {
      stage.current = walkPreview(canvas.current!, barber);
    } catch {
      setFailed(true);
    }
    return () => stage.current?.dispose();
  }, []);
  useLayoutEffect(() => {
    stage.current?.set(appearance, (part, urls) => setImages((current) => ({ ...current, [part]: urls })));
  }, [appearance]);

  function face(direction: number, reset = false) {
    setAngle(direction);
    stage.current?.turn(direction, reset);
  }
  return (
    <>
      <section class="stage">
        <header>
          <div>
            <small>{stripRuby(labels.role)}</small>
            <h1>{labels.name}</h1>
          </div>
          <div class="actions">
            <button aria-label={labels.zoomOut} onClick={() => stage.current?.scale(1 / 1.22)}>
              −
            </button>
            <button aria-label={labels.resetView} onClick={() => face(0, true)}>
              <svg viewBox="0 0 24 24">
                <path d="M3 11a9 9 0 1 1 3 8M3 4v7h7" />
              </svg>
            </button>
            <button aria-label={labels.zoomIn} onClick={() => stage.current?.scale(1.22)}>
              ＋
            </button>
          </div>
        </header>
        <div class="model">
          {failed && <p role="alert">{labels.error}</p>}
          <canvas
            ref={canvas}
            aria-label={labels.stage}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              stage.current?.start(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (stage.current?.move(e.clientX, e.clientY)) setAngle(null);
            }}
            onLostPointerCapture={() => stage.current?.end()}
            onWheel={(e) => {
              e.preventDefault();
              stage.current?.scale(Math.exp(-e.deltaY * 0.0014));
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
                face((angle ?? 0) + (e.key === 'ArrowRight' ? 0.3 : -0.3));
            }}
          />
        </div>
        <nav class="actions">
          {[labels.front, labels.side, labels.back].map((name, i) => {
            const direction = (-i * Math.PI) / 2;
            return (
              <button key={name} aria-pressed={angle === direction} onClick={() => face(direction)}>
                {stripRuby(name)}
              </button>
            );
          })}
          <button
            aria-pressed={walking}
            onClick={() => {
              stage.current?.walk(!walking);
              setWalking(!walking);
            }}
          >
            <svg viewBox="0 0 24 24">
              <circle cx="14" cy="4" r="2" />
              <path d="m5 12 3-4 4-1 4 5 4 1M12 7l-2 7 5 3 1 5m-6-8-2 5-5 3" />
            </svg>
            {stripRuby(walking ? labels.stop : labels.walk)}
          </button>
        </nav>
      </section>
      {wardrobe ? (
        <HaruWardrobe
          equipment={appearance.equipment ?? {}}
          change={(equipment) => setAppearance({ ...appearance, equipment })}
        />
      ) : (
        <section class="editor" data-barber={barber} aria-label={barber ? field.roleBarber : newGame.look}>
          <div class="toolbar">
            <h2>{barber ? field.roleBarber : newGame.look}</h2>
            <div class="tabs">
              {steps.map(({ label }, i) => (
                <button key={label} aria-pressed={i === step} onClick={() => setStep(i)}>
                  {newGame[label]}
                </button>
              ))}
            </div>
            <button class="restore" onClick={() => setAppearance(HARU_APPEARANCE)}>
              <svg viewBox="0 0 24 24">
                <path d="M3 11a9 9 0 1 1 3 8M3 4v7h7" />
              </svg>
              {labels.resetLook}
            </button>
          </div>
          {steps.map((group, i) => (
            <div class="category" data-active={step === i} key={group.label}>
              {group.parts.map((part) => {
                const [label, names] = parts[part];
                const colors =
                  barber && part === 'hair' ? BARBER_HAIR : PALETTES[part as keyof typeof PALETTES];
                const count = !barber && part === 'hairStyle' ? HERO_HAIR_STYLES : colors?.length;
                const values = names.split(',').slice(0, count);
                const selected = appearance[part] ?? 0;
                return (
                  <div
                    role="group"
                    aria-label={label}
                    key={part}
                    data-part={part}
                    class={colors ? 'palette' : 'shapes'}
                  >
                    <div class="label">
                      {label}
                      <span>{values[selected]}</span>
                    </div>
                    <div class="choices">
                      {values.map((name, index) => (
                        <button
                          key={name}
                          aria-label={label + '：' + name}
                          aria-pressed={selected === index}
                          title={name}
                          onClick={() => {
                            if (selected !== index) setAppearance({ ...appearance, [part]: index });
                          }}
                        >
                          {colors ? (
                            <span class="swatch" style={{ backgroundColor: colors[index] }} />
                          ) : (
                            <>
                              <img alt="" draggable={false} src={images[part as Shape]?.[index]} />
                              {name}
                            </>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
render(<HaruViewer />, document.querySelector('main')!);
