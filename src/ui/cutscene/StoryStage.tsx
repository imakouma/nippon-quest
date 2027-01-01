import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { HeroAppearance } from '../../rendering/characters';
import type { createStoryStage, StoryCue } from '../../rendering/storyStage';
import { show3dError } from '../require3d';

export function StoryStage({ appearance, cue }: { appearance: HeroAppearance; cue: StoryCue }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof createStoryStage>>(undefined);
  const current = useRef(cue);
  useLayoutEffect(() => {
    current.current = cue;
    stage.current?.cue(cue);
  }, [cue]);
  useEffect(() => {
    const node = canvas.current!;
    let closed = false;
    const fail = (cause?: unknown) => {
      if (!closed) show3dError(cause);
    };
    node.addEventListener('webglcontextlost', fail);
    void import('../../rendering/storyStage')
      .then(({ createStoryStage }) => {
        if (closed) return;
        const view = createStoryStage(node, appearance);
        if (!view) return fail();
        stage.current = view;
        view.cue(current.current);
        node.dataset.rendered = 'true';
      })
      .catch(fail);
    return () => {
      closed = true;
      node.removeEventListener('webglcontextlost', fail);
      stage.current?.dispose();
      stage.current = undefined;
    };
  }, [appearance]);
  return <canvas class="nq-story-stage" aria-hidden="true" ref={canvas} />;
}
