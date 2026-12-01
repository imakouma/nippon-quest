import { useLayoutEffect, useRef } from 'preact/hooks';
import type { RoadmapAtlasProgress, RoadmapNode } from '../../shared/menuModel';
import { displayText } from '../ruby';
import { t } from '../i18n';

interface Props {
  progress: RoadmapAtlasProgress;
  subject: string;
  availableNodes: RoadmapNode[];
  onClose: () => void;
  onUnit: (node: RoadmapNode) => void;
}

export function RoadmapAtlas({ progress, subject, availableNodes, onClose, onUnit }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const subjects = [...new Set(availableNodes.map((n) => n.subject))];
  const revealed = availableNodes.filter((n) => n.atlasUnit && n.visibility === 'revealed');
  const sendProgress = () =>
    frame.current?.contentWindow?.postMessage(
      {
        type: 'nq-atlas-state',
        subject,
        subjects,
        ...progress,
        unitStates: Object.fromEntries(
          availableNodes.filter((n) => n.atlasUnit).map((n) => [n.atlasUnit, n.state]),
        ),
        revealable: revealed.map((n) => n.atlasUnit),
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
          const node = revealed.find((n) => n.atlasUnit === event.data.unit);
          if (node) onUnit(node);
          break;
        }
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [subject, progress, availableNodes, onClose, onUnit]);
  return (
    <iframe
      ref={frame}
      class="nq-roadmap-atlas"
      title={displayText(t('field.roadmapAtlas'))}
      src={
        import.meta.env.BASE_URL +
        'learning-atlas/math-atlas.html?game=1&subject=' +
        encodeURIComponent(subject)
      }
      onLoad={sendProgress}
    />
  );
}
