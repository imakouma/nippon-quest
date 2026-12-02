import { useLayoutEffect, useRef } from 'preact/hooks';
import { availableRoadmapSubjects, ROADMAP_SUBJECT_ORDER } from '../../core/learning/subjectUnlocks';
import type { RoadmapAtlasProgress, RoadmapNode } from '../../shared/menuModel';
import { displayText } from '../ruby';
import { t } from '../i18n';

interface Props {
  progress: RoadmapAtlasProgress;
  nodes: RoadmapNode[];
  developerMode?: boolean;
  focusKey?: string;
  selectedSubject?: string;
  initialGrade?: number;
  onClose: () => void;
  onUnit: (node: RoadmapNode) => void;
}

export function RoadmapAtlas({
  progress,
  nodes,
  developerMode,
  focusKey,
  selectedSubject,
  initialGrade,
  onClose,
  onUnit,
}: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const allowed = availableRoadmapSubjects(nodes, developerMode ?? false);
  const availableNodes = nodes.filter((node) => node.atlasUnit && allowed.has(node.subject));
  const subjects = ROADMAP_SUBJECT_ORDER.filter((subject) =>
    availableNodes.some((node) => node.subject === subject),
  );
  const practiceable = availableNodes.filter(
    (node) => node.visibility === 'revealed' && node.state !== 'locked',
  );
  const focusedUnit = practiceable.find((node) => node.id === focusKey);
  const subject =
    focusedUnit?.subject ??
    (selectedSubject && subjects.some((key) => key === selectedSubject) ? selectedSubject : undefined) ??
    subjects.find((key) => practiceable.some((node) => node.subject === key && node.state === 'current')) ??
    subjects[0] ??
    'sansu';
  const sendProgress = () =>
    frame.current?.contentWindow?.postMessage(
      {
        type: 'nq-atlas-state',
        subject,
        subjects,
        focusedUnit: focusedUnit?.atlasUnit,
        ...progress,
        unitStates: Object.fromEntries(availableNodes.map((node) => [node.atlasUnit, node.state])),
        revealable: practiceable.map((n) => n.atlasUnit),
      },
      location.origin,
    );
  useLayoutEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== location.origin) return;
      switch (event.data?.type) {
        case 'nq-atlas-ready':
          sendProgress();
          break;
        case 'nq-atlas-close':
          onClose();
          break;
        case 'nq-atlas-unit': {
          const node = practiceable.find((n) => n.atlasUnit === event.data.unit);
          if (node) onUnit(node);
          break;
        }
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  });
  return (
    <iframe
      ref={frame}
      class="nq-roadmap-atlas"
      title={displayText(t('field.roadmapAria'))}
      src={
        import.meta.env.BASE_URL +
        'learning-atlas/math-atlas.html?game=1&subject=' +
        encodeURIComponent(subject) +
        (initialGrade ? `&grade=${initialGrade}` : '')
      }
      onLoad={sendProgress}
    />
  );
}
