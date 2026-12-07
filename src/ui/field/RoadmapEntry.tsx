import { useMemo, useRef, useState } from 'preact/hooks';
import { isCompletedRoadmapProgress } from '../../core/learning/subjectUnlocks';
import type { RoadmapNode } from '../../shared/menuModel';
import { RubyLabel } from '../RubyLabel';
import { t } from '../i18n';
import { displayText, stripRuby } from '../ruby';
import eigoCover from './roadmap-eigo-cover.webp';
import kokugoGradeOneCover from './roadmap-kokugo-grade-one.webp';
import rikaCover from './roadmap-rika-cover.webp';
import sansuCover from './roadmap-sansu-cover.webp';
import seikatsuCover from './roadmap-seikatsu-cover.webp';
import shakaiCover from './roadmap-shakai-cover.webp';

const SUBJECTS = [
  ['kokugo', '#e76b64', 1, kokugoGradeOneCover],
  ['sansu', '#72ace7', 1, sansuCover],
  ['seikatsu', '#417d5a', 1, seikatsuCover],
  ['rika', '#8acb72', 3, rikaCover],
  ['shakai', '#f3d365', 3, shakaiCover],
  ['eigo', '#ec97b6', 3, eigoCover],
] as const;

type Props = {
  nodes: RoadmapNode[];
  available: Set<string>;
  onOpen: (subject: string, grade: number) => void;
  onContinue: (unitId: string) => void;
};

export function RoadmapEntryTitle() {
  return (
    <h2 class="nq-learning-entry-title">
      <RubyLabel text={t('field.learningEntryTitle')} />
      <img src={import.meta.env.BASE_URL + 'assets/sprites/monsters/iwate-kodamaru.png'} alt="" />
    </h2>
  );
}

export function RoadmapEntry({ nodes, available, onOpen, onContinue }: Props) {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const pendingCoverFocus = useRef<{ subject: string; grade: number } | null>(null);
  const progressBySubject = useMemo(() => {
    const subjects = new Map<string, Map<number, { total: number; done: number; unlocked: boolean }>>();
    for (const node of nodes) {
      if (node.courseKind === 'supplementary') continue;
      const { subject, grade } = node;
      let grades = subjects.get(subject);
      if (!grades) {
        grades = new Map();
        subjects.set(subject, grades);
      }
      const progress = grades.get(grade) ?? { total: 0, done: 0, unlocked: false };
      progress.total++;
      if (isCompletedRoadmapProgress(node)) progress.done++;
      if (node.state !== 'locked') progress.unlocked = true;
      grades.set(grade, progress);
    }
    return subjects;
  }, [nodes]);
  const recent = useMemo(() => {
    let latest: RoadmapNode | undefined;
    let latestTime = -Infinity;
    for (const node of nodes) {
      const time = node.lastStudiedAt;
      if (
        time &&
        time > latestTime &&
        available.has(node.subject) &&
        node.visibility === 'revealed' &&
        node.state !== 'locked'
      ) {
        latest = node;
        latestTime = time;
      }
    }
    return latest;
  }, [nodes, available]);

  return (
    <section class="nq-learning-entry" aria-label={displayText(t('field.learningEntryTitle'))}>
      <div class="nq-learning-books">
        {SUBJECTS.map(([subject, color, illustratedGrade, cover]) => {
          const progress = progressBySubject.get(subject);
          const grades = [...(progress?.keys() ?? [])].sort((a, b) => a - b);
          const open = available.has(subject);
          const unlocked = open ? grades.filter((grade) => progress?.get(grade)?.unlocked) : [];
          const books = unlocked.length ? unlocked : grades.slice(0, 1);
          const selection = selected[subject];
          const grade =
            selection !== undefined && books.includes(selection) ? selection : (books.at(-1) ?? 1);
          const { done = 0, total = 0 } = progress?.get(grade) ?? {};
          const enabled = open && total > 0;
          const title = t(`field.roadmapSubjectLong.${subject}`);
          const spine = stripRuby(title);
          const year = (n: number) => t('field.learningBookGrade', { n });
          return (
            <div
              key={subject}
              class={`nq-learning-stack nq-learning-stack-${subject}`}
              style={{ '--cover': color }}
            >
              <div class="nq-learning-spines">
                {books
                  .filter((n) => n !== grade)
                  .map((n) => (
                    <button
                      type="button"
                      key={n}
                      class="nq-learning-stacked-spine"
                      aria-label={`${displayText(title)} ${displayText(year(n))}`}
                      onClick={(event) => {
                        if (event.detail === 0 && document.activeElement === event.currentTarget) {
                          pendingCoverFocus.current = { subject, grade: n };
                        }
                        setSelected((previous) => ({ ...previous, [subject]: n }));
                      }}
                    >
                      <span aria-hidden="true">{spine}</span>
                      <span aria-hidden="true">{displayText(year(n))}</span>
                    </button>
                  ))}
              </div>
              <button
                key={grade}
                ref={(button) => {
                  const pending = pendingCoverFocus.current;
                  if (button && pending?.subject === subject && pending.grade === grade) {
                    pendingCoverFocus.current = null;
                    button.focus({ preventScroll: true });
                  }
                }}
                type="button"
                class={`nq-learning-book nq-learning-book-${subject}${selection === grade ? ' nq-learning-book-lift' : ''}`}
                disabled={!enabled}
                onClick={() => onOpen(subject, grade)}
              >
                <span class="nq-learning-spine" aria-hidden="true">
                  <span>{spine}</span>
                  <span>{displayText(year(grade))}</span>
                </span>
                {grade === illustratedGrade ? (
                  <img
                    class="nq-learning-cover-art"
                    src={cover}
                    alt={`${displayText(title)} ${displayText(year(grade))}`}
                  />
                ) : (
                  <>
                    <strong>
                      <RubyLabel text={title} />
                    </strong>
                    <span class="nq-learning-book-grade">{displayText(year(grade))}</span>
                  </>
                )}
                <span
                  class="nq-learning-meter"
                  style={{ '--progress': `${total ? (done / total) * 100 : 0}%` }}
                >
                  {enabled ? (
                    <>
                      <span class="nq-learning-meter-fill" aria-hidden="true" />
                      <span class="nq-learning-meter-count">
                        {done} / {total}
                      </span>
                    </>
                  ) : (
                    <RubyLabel text={t('field.learningLocked')} />
                  )}
                </span>
              </button>
            </div>
          );
        })}
        {['upper', 'lower'].map((row) => (
          <span key={row} class={`nq-learning-shelf nq-learning-shelf-${row}`} aria-hidden="true">
            <span />
          </span>
        ))}
      </div>
      {recent && (
        <button type="button" class="nq-learning-continue" onClick={() => onContinue(recent.id)}>
          <RubyLabel text={t('field.learningContinue')} /> › <RubyLabel text={recent.name} />
        </button>
      )}
    </section>
  );
}
