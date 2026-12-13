import { h, render } from 'preact';
import type { QuestionRenderer } from '../../contracts';
import { t } from '../../../ui/i18n';
import { RubyLabel } from '../../../ui/RubyLabel';
import { fitSplitQuestionText } from './fitSplitQuestionText';
import { prepareQuestionImages, questionImagePaths } from '../../questionImages';

const DESIGN_WIDTH = 960;
const DESIGN_HEIGHT = 540;

function questionDesign(width: number, height: number) {
  return width > 0 && width <= 600 && height > width
    ? { width: 400, height: 640, layout: 'portrait' }
    : { width: DESIGN_WIDTH, height: DESIGN_HEIGHT, layout: 'landscape' };
}

export function questionScale(width: number, height: number, contentHeight: number): number {
  const design = questionDesign(width, height);
  return Math.max(0, Math.min(width / design.width, height / Math.max(design.height, contentHeight)));
}

export function fitQuestionViewport(viewport: HTMLElement, canvas: HTMLElement): void {
  const { clientWidth, clientHeight } = viewport;
  const design = questionDesign(clientWidth, clientHeight);
  // The outer frame already scales as a unit. Split questions lay out inside its actual body.
  const question = canvas.querySelector<HTMLElement>(':scope > .nq-q-split');
  const fitBody =
    design.layout === 'landscape' &&
    clientWidth > 0 &&
    clientHeight > 0 &&
    viewport.closest('.nq-bq-host') &&
    question;
  const width = fitBody ? clientWidth : design.width;
  const minHeight = fitBody ? clientHeight : design.height;
  canvas.dataset.layout = design.layout;
  canvas.style.width = `${width}px`;
  canvas.style.minHeight = `${minHeight}px`;
  canvas.style.height = fitBody ? `${minHeight}px` : '';
  if (fitBody) fitSplitQuestionText(fitBody, minHeight);
  else if (question) {
    question.querySelector<HTMLElement>(':scope > .nq-q-prompt')?.style.removeProperty('grid-template-rows');
    for (const label of question.querySelectorAll<HTMLElement>('.nq-q-prompt p, .nq-choice-content')) {
      label.style.removeProperty('font-size');
      label.style.removeProperty('transform');
    }
    for (const image of question.querySelectorAll<HTMLElement>('.nq-choice-content img')) {
      image.style.removeProperty('max-height');
    }
  }
  const height = Math.max(minHeight, canvas.scrollHeight);
  const scale = Math.min(clientWidth / width, clientHeight / height);
  canvas.style.transform = `scale(${scale})`;
  canvas.style.left = `${Math.max(0, (clientWidth - width * scale) / 2)}px`;
  canvas.style.top = `${Math.max(0, (clientHeight - height * scale) / 2)}px`;
  viewport.dataset.scale = String(scale);
  viewport.dataset.contentHeight = String(height);
}

/** Every registered renderer uses the same coordinates in the game, preview and audit. */
export function withQuestionViewport(renderer: QuestionRenderer): QuestionRenderer {
  return {
    ...renderer,
    async mount(ctx) {
      const viewport = document.createElement('div');
      viewport.className = 'nq-question-viewport';
      const canvas = document.createElement('div');
      canvas.className = 'nq-question-canvas';
      viewport.append(canvas);
      ctx.container.append(viewport);
      const fit = () => fitQuestionViewport(viewport, canvas);
      const observer = new ResizeObserver(fit);
      observer.observe(viewport);
      observer.observe(canvas);
      try {
        const paths = questionImagePaths(ctx.question.payload);
        let assets = ctx.assets;
        if (paths.length && typeof Image.prototype.decode === 'function' && !ctx.signal?.aborted) {
          const pending = document.createElement('div');
          pending.className = 'nq-q nq-question-pending';
          const payload = ctx.question.payload as { prompt?: unknown } | null | undefined;
          const prompt = payload?.prompt;
          render(
            h(
              'div',
              null,
              typeof prompt === 'string' && prompt.trim()
                ? h(RubyLabel, { text: prompt, grade: ctx.grade, as: 'p', class: 'nq-q-prompt' })
                : null,
              h('p', { class: 'nq-question-image-loading', role: 'status' }, t('question.loadingImages')),
            ),
            pending,
          );
          canvas.append(pending);
          try {
            assets = await prepareQuestionImages(paths, assets, ctx.signal);
          } finally {
            render(null, pending);
            pending.remove();
          }
        }
        const result = renderer.mount({ ...ctx, assets, container: canvas });
        fit();
        void document.fonts?.ready.then(() => {
          if (canvas.isConnected) fit();
        });
        return await result;
      } finally {
        observer.disconnect();
        viewport.remove();
      }
    },
  };
}
