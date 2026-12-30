import { MonsterThumbnail } from '../orchardBattle/MonsterThumbnail';
import { useMemo, useRef, useState } from 'preact/hooks';
import { isCompletedRoadmapProgress } from '../../core/learning/subjectUnlocks';
import type { RoadmapNode } from '../../shared/menuModel';
import { RubyLabel } from '../RubyLabel';
import { t } from '../i18n';
import { displayText, stripRuby } from '../ruby';
import { ROADMAP_SUBJECTS } from './roadmapCoverArt';

const gradeCovers = import.meta.glob<string>('./roadmap-covers/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

type Props = {
  nodes: RoadmapNode[];
  available: Set<string>;
  onOpen: (subject: string, grade: number) => void;
};

export function RoadmapEntryTitle() {
  return (
    <h2 class="nq-learning-entry-title">
      <RubyLabel text={t('field.learningEntryTitle')} />
      <MonsterThumbnail id="iwate-kodamaru" />
    </h2>
  );
}

export function RoadmapEntry({ nodes, available, onOpen }: Props) {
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

  return (
    <section class="nq-learning-entry" aria-label={displayText(t('field.learningEntryTitle'))}>
      <div class="nq-learning-books">
        {ROADMAP_SUBJECTS.map(([subject, color, firstGrade, lastGrade, firstCover]) => {
          const progress = progressBySubject.get(subject);
          const grades = Array.from({ length: lastGrade - firstGrade + 1 }, (_, index) => firstGrade + index);
          const open = available.has(subject);
          const unlocked = open ? grades.filter((grade) => progress?.get(grade)?.unlocked) : [];
          const defaultGrade = unlocked.at(-1) ?? firstGrade;
          const selection = selected[subject];
          const grade = selection ?? defaultGrade;
          const cover =
            grade === firstGrade ? firstCover : gradeCovers[`./roadmap-covers/${subject}-${grade}.webp`];
          const { done = 0, total = 0 } = progress?.get(grade) ?? {};
          const enabled = open && total > 0 && (grade === defaultGrade || unlocked.includes(grade));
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
                {grades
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
                aria-disabled={!enabled}
                onClick={() => {
                  if (enabled) onOpen(subject, grade);
                }}
              >
                <span class="nq-learning-spine" aria-hidden="true">
                  <span>{spine}</span>
                  <span>{displayText(year(grade))}</span>
                </span>
                {cover ? (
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
    </section>
  );
}
