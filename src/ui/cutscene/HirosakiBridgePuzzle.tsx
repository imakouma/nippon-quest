import { bridgeGaps as gaps, renderBridge } from '../../rendering/hirosakiBridge';
import { h, render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { show3dError } from '../require3d';
import { useModalFocus } from '../useModalFocus';
import { RubyLabel } from '../RubyLabel';
import './hirosakiBridge.css';

const boards = ['short', 'long'] as const;
type Board = (typeof boards)[number];
const copy = (key: string, values?: Record<string, string | number>) =>
  t(`field.hirosakiBridge.${key}`, values);

function BridgePuzzle({ finish }: { finish(solved: boolean): void }) {
  const root = useRef<HTMLElement>(null);
  useModalFocus(root, 'button');
  const [selected, select] = useState<Board | null>(null);
  const [placed, place] = useState<readonly number[]>([]);
  const [status, setStatus] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof renderBridge>>(undefined);
  useEffect(() => {
    const node = canvas.current!;
    const fail = (error?: unknown) => {
      node.removeEventListener('webglcontextlost', fail);
      view.current?.dispose();
      view.current = undefined;
      show3dError(error);
    };
    node.addEventListener('webglcontextlost', fail);
    try {
      view.current = renderBridge(node);
      if (!view.current) fail();
    } catch (error) {
      fail(error);
    }
    return () => {
      node.removeEventListener('webglcontextlost', fail);
      view.current?.dispose();
      view.current = undefined;
    };
  }, []);
  useEffect(() => view.current?.setPlaced(placed), [placed]);
  const solved = placed.length === gaps.length;

  function fit(index: number) {
    if (!selected) {
      setStatus(copy('selectFirst'));
      return;
    }
    if (selected !== gaps[index]) {
      setStatus(copy('wrongSize'));
      return;
    }
    place([...placed, index]);
    select(null);
    setStatus(placed.length + 1 === gaps.length ? copy('ready') : copy('fitted'));
  }

  return (
    <section
      ref={root}
      class="nq-bridge-puzzle"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nq-bridge-title"
    >
      <div class="nq-win nq-bridge-panel">
        <h2 id="nq-bridge-title">
          <RubyLabel text={copy('title')} />
        </h2>
        <p>
          <RubyLabel text={copy('instructions')} />
        </p>
        <div class="nq-bridge-pieces">
          {boards.map((board) => (
            <button
              key={board}
              type="button"
              data-board={board}
              aria-pressed={selected === board}
              disabled={solved || gaps.every((gap, index) => gap !== board || placed.includes(index))}
              onClick={() => {
                select(board);
                setStatus(copy('selectGap'));
              }}
            >
              <span class={`nq-bridge-board nq-bridge-${board}`} aria-hidden="true" />
              <RubyLabel text={copy(board)} />
            </button>
          ))}
        </div>
        <div class="nq-bridge-deck">
          <canvas aria-hidden="true" ref={canvas} />
          {gaps.map((_, index) => (
            <button
              key={index}
              type="button"
              data-gap={index + 1}
              aria-label={copy(placed.includes(index) ? 'filledGap' : 'gap', { number: index + 1 })}
              disabled={placed.includes(index)}
              onClick={() => fit(index)}
            >
              <span aria-hidden="true">{index + 1}</span>
            </button>
          ))}
        </div>
        <p class="nq-bridge-status" role="status">
          <RubyLabel text={status} />
        </p>
        <div class="nq-bridge-actions">
          <button type="button" disabled={!solved} onClick={() => finish(true)}>
            <RubyLabel text={copy('repair')} />
          </button>
          <button type="button" onClick={() => finish(false)}>
            <RubyLabel text={copy('leave')} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function playHirosakiBridgePuzzle(root: HTMLElement): Promise<boolean> {
  return new Promise((resolve) => {
    render(
      h(BridgePuzzle, {
        finish: (solved) => {
          render(null, root);
          resolve(solved);
        },
      }),
      root,
    );
  });
}
