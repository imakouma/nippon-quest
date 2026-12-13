import eigoCover from './roadmap-eigo-cover.webp';
import kokugoGradeOneCover from './roadmap-kokugo-grade-one.webp';
import rikaCover from './roadmap-rika-cover.webp';
import sansuCover from './roadmap-sansu-cover.webp';
import seikatsuCover from './roadmap-seikatsu-cover.webp';
import shakaiCover from './roadmap-shakai-cover.webp';

export const ROADMAP_SUBJECTS = [
  ['kokugo', '#e76b64', 1, 6, kokugoGradeOneCover],
  ['sansu', '#72ace7', 1, 6, sansuCover],
  ['seikatsu', '#417d5a', 1, 2, seikatsuCover],
  ['rika', '#8acb72', 3, 6, rikaCover],
  ['shakai', '#f3d365', 3, 6, shakaiCover],
  ['eigo', '#ec97b6', 3, 6, eigoCover],
] as const;

let pending: Promise<void> | undefined;

export function preloadRoadmapCovers(): Promise<void> {
  pending ??= (async () => {
    const decoded = ROADMAP_SUBJECTS.map(([, , , , cover]) => {
      const image = new Image();
      image.src = cover;
      return image.decode().catch(() => undefined);
    });
    // Decorative art must never prevent starting the game on a slow connection.
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all(decoded),
        new Promise<void>((resolve) => {
          timeout = setTimeout(resolve, 3000);
        }),
      ]);
    } finally {
      clearTimeout(timeout);
    }
  })();
  return pending;
}
