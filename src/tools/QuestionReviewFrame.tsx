import { useLayoutEffect, useRef } from 'preact/hooks';
import { QuestionFrame } from '../ui/QuestionFrame';

export function QuestionReviewFrame({ host, title }: { host: HTMLElement; title: string }) {
  const canvas = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = canvas.current!;
    const stage = element.parentElement!;
    const fit = () => {
      const { clientWidth, clientHeight } = stage;
      const portrait = clientHeight > clientWidth;
      const width = portrait ? 400 : 960;
      // Allow the shared header and tall diagram prompts to fit at the same scale.
      const height = portrait ? 840 : 540;
      const scale = Math.min(clientWidth / width, clientHeight / height);
      element.style.width = `${width}px`;
      element.style.height = `${height}px`;
      element.style.transform = `translate(-50%, -50%) scale(${scale})`;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    fit();
    return () => observer.disconnect();
  }, []);

  return (
    <div class="pg-stage-canvas" ref={canvas}>
      <QuestionFrame host={host} title={title} embedded />
    </div>
  );
}
