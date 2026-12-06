import type { AssetResolver } from '../../contracts';

const IMAGE_KEYS = new Set(['image', 'promptImage', 'guideImage']);
const IMAGE_WAIT_MS = 10_000;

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

async function decodeImage(url: string): Promise<void> {
  const image = new Image();
  image.fetchPriority = 'high';
  image.src = url;
  await image.decode();
}

/** Wait for diagrams before the clock starts. Retry an unsuccessful transfer with a fresh URL. */
export async function prepareQuestionImages(
  paths: readonly string[],
  assets: AssetResolver,
  signal?: AbortSignal,
): Promise<AssetResolver> {
  const retries = new Map<string, string>();
  let timeout = 0;
  let stop: () => void = () => {};
  const deadline = new Promise<void>((resolve) => {
    stop = resolve;
    timeout = window.setTimeout(resolve, IMAGE_WAIT_MS);
    signal?.addEventListener('abort', stop, { once: true });
  });
  try {
    if (signal?.aborted) return assets;
    await Promise.race([
      deadline,
      Promise.all(
        paths.map(async (path) => {
          const original = assets.image(path);
          try {
            await decodeImage(original);
          } catch {
            if (signal?.aborted) return;
            const retry = new URL(original, document.baseURI);
            retry.searchParams.set('nq-image-retry', String(Date.now()));
            try {
              await decodeImage(retry.href);
              retries.set(path, retry.href);
            } catch {
              // The renderer can still show the image's alternate text or its own fallback.
            }
          }
        }),
      ),
    ]);
    return { ...assets, image: (path) => retries.get(path) ?? assets.image(path) };
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', stop);
  }
}
