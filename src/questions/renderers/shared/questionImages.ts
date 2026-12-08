import type { AssetResolver } from '../../contracts';

const IMAGE_KEYS = new Set(['image', 'promptImage', 'guideImage']);

export function questionImagePaths(payload: unknown): string[] {
  const paths = new Set<string>();
  function visit(value: unknown): void {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (IMAGE_KEYS.has(key) && typeof child === 'string' && child) paths.add(child);
      else visit(child);
    }
  }
  visit(payload);
  return [...paths];
}

const preloadedImages = new Map<string, Promise<HTMLImageElement>>();
const maxPreloadedImages = 24;

async function decodeImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.fetchPriority = 'high';
  image.src = url;
  await image.decode();
  return image;
}

/** Reuse the same decoded image when the predicted question is opened. */
export function preloadQuestionImage(url: string): void {
  if (preloadedImages.has(url)) return;
  const pending = decodeImage(url);
  preloadedImages.set(url, pending);
  if (preloadedImages.size > maxPreloadedImages) {
    const oldest = preloadedImages.keys().next().value;
    if (oldest !== undefined) preloadedImages.delete(oldest);
  }
  void pending.catch(() => {
    if (preloadedImages.get(url) === pending) preloadedImages.delete(url);
  });
}

/** Wait for diagrams before the clock starts. Retry an unsuccessful transfer with a fresh URL. */
export async function prepareQuestionImages(
  paths: readonly string[],
  assets: AssetResolver,
  signal?: AbortSignal,
): Promise<AssetResolver> {
  const decoded = new Map<string, HTMLImageElement>();
  const prepare = async (path: string) => {
    const original = assets.image(path);
    try {
      decoded.set(path, await (preloadedImages.get(original) ?? decodeImage(original)));
    } catch {
      if (signal?.aborted) return;
      const retry = new URL(original, document.baseURI);
      retry.searchParams.set('nq-image-retry', String(Date.now()));
      try {
        decoded.set(path, await decodeImage(retry.href));
      } catch {
        // A failed transfer can still use the renderer's alternate text or fallback.
      }
    }
  };

  if (signal?.aborted) return assets;
  const ready = Promise.all(paths.map(prepare));
  if (signal) {
    let stop: () => void = () => {};
    const aborted = new Promise<void>((resolve) => {
      stop = resolve;
      signal.addEventListener('abort', stop, { once: true });
    });
    try {
      if (!signal.aborted) await Promise.race([ready, aborted]);
    } finally {
      signal.removeEventListener('abort', stop);
    }
  } else {
    await ready;
  }

  // Hold the decoded images until the renderer has used them. Keep the actual URLs for renderer CSS.
  return { ...assets, image: (path) => decoded.get(path)?.src ?? assets.image(path) };
}
