import { afterEach, expect, it, vi } from 'vitest';
import {
  preloadQuestionImage,
  prepareQuestionImages,
} from '../../src/questions/renderers/shared/questionImages';

const assets = { image: (path: string) => '/assets/' + path, audio: (path: string) => '/assets/' + path };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('keeps waiting for a slow question image beyond the previous ten-second deadline', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      async decode() {
        await new Promise<void>((resolve) => setTimeout(resolve, 12_000));
      }
    },
  );
  const ready = vi.fn();
  const prepared = prepareQuestionImages(['question.jpg'], assets).then(ready);
  await vi.advanceTimersByTimeAsync(11_000);
  expect(ready).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1_000);
  await prepared;
  expect(ready.mock.calls[0]?.[0].image('question.jpg')).toBe('/assets/question.jpg');
});

it('stops waiting when the question is cancelled', async () => {
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      decode() {
        return new Promise<void>(() => {});
      }
    },
  );
  const controller = new AbortController();
  const prepared = prepareQuestionImages(['question.jpg'], assets, controller.signal);
  controller.abort();
  expect((await prepared).image('question.jpg')).toBe('/assets/question.jpg');
});

it('shares an in-flight preload and reuses the decoded image when the question opens', async () => {
  let finishDecode!: () => void;
  const pending = new Promise<void>((resolve) => {
    finishDecode = resolve;
  });
  const decode = vi.fn(() => pending);
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      decode = decode;
    },
  );

  preloadQuestionImage('/assets/predicted.jpg');
  preloadQuestionImage('/assets/predicted.jpg');
  const prepared = prepareQuestionImages(['predicted.jpg'], assets);
  expect(decode).toHaveBeenCalledTimes(1);
  finishDecode();
  await prepared;
  expect((await prepareQuestionImages(['predicted.jpg'], assets)).image('predicted.jpg')).toBe(
    '/assets/predicted.jpg',
  );
  expect(decode).toHaveBeenCalledTimes(1);
});
