import { useState } from 'preact/hooks';
import { ROADMAP_SUBJECT_ORDER } from '../../core/learning/subjectUnlocks';
import type { RoadmapNode } from '../../shared/menuModel';
import { PixelIcon } from '../PixelIcon';
import { RubyLabel } from '../RubyLabel';
import { t } from '../i18n';
import { displayText } from '../ruby';

const completed = (node: RoadmapNode) => node.state === 'cleared' || node.state === 'review';

type Props = {
  nodes: RoadmapNode[];
  available: Set<string>;
  onOpen: (subject: string) => void;
  onContinue: (unitId: string) => void;
};

export function RoadmapEntry({ nodes, available, onOpen, onContinue }: Props) {
  const [details, setDetails] = useState(false);
  const recent = nodes
    .filter(
      (node) =>
        node.lastStudiedAt &&
        available.has(node.subject) &&
        node.visibility === 'revealed' &&
        node.state !== 'locked',
    )
    .sort((a, b) => (b.lastStudiedAt ?? 0) - (a.lastStudiedAt ?? 0))[0];
  const label = (subject: string) => t(`field.roadmapSubjectLong.${subject}`);
  const subjectNodes = (subject: string) =>
    nodes.filter((node) => node.subject === subject && node.courseKind !== 'supplementary');
  return (
    <section class="nq-learning-entry" aria-label={displayText(t('field.learningEntryTitle'))}>
      <h2>
        <RubyLabel text={t('field.learningEntryTitle')} />
      </h2>
      {recent && (
        <button type="button" class="nq-learning-continue" onClick={() => onContinue(recent.id)}>
          <PixelIcon name={`subj-${recent.subject}`} scale={4} />
          <span>
            <small>
              <RubyLabel text={t('field.learningContinue')} />
            </small>
            <strong>
              <RubyLabel text={label(recent.subject)} />・<RubyLabel text={recent.name} />
            </strong>
          </span>
          <span class="nq-learning-continue-action">
            <RubyLabel text={t('field.learningContinueAction')} /> ›
          </span>
        </button>
      )}
      {details ? (
        <div class="nq-learning-details">
          <table>
            <thead>
              <tr>
                <th>
                  <RubyLabel text={t('field.learningSubject')} />
                </th>
                {[1, 2, 3, 4, 5, 6].map((grade) => (
                  <th key={grade}>
                    {grade}
                    <RubyLabel text={t('field.learningGradeShort')} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROADMAP_SUBJECT_ORDER.map((subject) => (
                <tr key={subject}>
                  <th>
                    <RubyLabel text={label(subject)} />
                  </th>
                  {[1, 2, 3, 4, 5, 6].map((grade) => {
                    const items = subjectNodes(subject).filter((node) => node.grade === grade);
                    return (
                      <td key={grade}>
                        {items.length ? `${items.filter(completed).length} / ${items.length}` : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" class="nq-learning-details-button" onClick={() => setDetails(false)}>
            <RubyLabel text={t('field.learningBackToSubjects')} />
          </button>
        </div>
      ) : (
        <>
          <p class="nq-learning-entry-label">
            <RubyLabel text={t('field.learningChooseSubject')} />
          </p>
          <div class="nq-learning-books">
            {ROADMAP_SUBJECT_ORDER.map((subject) => {
              const items = subjectNodes(subject);
              const count = items.filter(completed).length;
              const unlocked = available.has(subject);
              return (
                <button
                  type="button"
                  key={subject}
                  class={`nq-learning-book nq-learning-book-${subject}`}
                  disabled={!unlocked}
                  onClick={() => onOpen(subject)}
                >
                  <PixelIcon name={`subj-${subject}`} scale={4} />
                  <strong>
                    <RubyLabel text={label(subject)} />
                  </strong>
                  <small>
                    {unlocked ? (
                      <RubyLabel
                        text={t('field.learningUnitsProgress', { done: count, total: items.length })}
                      />
                    ) : (
                      <RubyLabel text={t('field.learningLocked')} />
                    )}
                  </small>
                  <span class="nq-learning-meter" aria-hidden="true">
                    <span style={{ width: `${items.length ? (count / items.length) * 100 : 0}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" class="nq-learning-details-button" onClick={() => setDetails(true)}>
            <RubyLabel text={t('field.learningDetails')} /> ›
          </button>
        </>
      )}
    </section>
  );
}
