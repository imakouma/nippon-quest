/**
 * "picture-word"（絵を 見て、あう 英単語の カードを えらぶ）レンダラー。Preact 実装。
 * このフォルダは contracts.ts と ../shared、../../ui 以外を知らない（Phaser 禁止・GameState 禁止）。
 * 点数：1 回目で 正解 1.0、2 回目 0.5、2 回 まちがえたら 0（正解を 見せて おわる）。
 */
import { h, render } from 'preact';

import type { QuestionRenderer, QuestionResult, RendererContext } from '../../contracts';
import { gamePicture, toPictureUrl } from '../shared/gamePictures';
import { shuffleIds } from '../shared/shuffle';
import { PictureWordView } from './PictureWordView';
import { pictureWordPayloadSchema } from './schema';

export const pictureWordRenderer: QuestionRenderer = {
  type: 'picture-word',
  schema: pictureWordPayloadSchema,
  async mount(ctx: RendererContext): Promise<QuestionResult> {
    const payload = pictureWordPayloadSchema.parse(ctx.question.payload);
    const key = payload.picture;
    let picture = key && gamePicture(key);
    // 追加の絵は問題レビューで選択された場合のみ取り込む。本編ビルドではこの分岐ごと除外する。
    if (
      key &&
      !picture &&
      (import.meta.env.DEV ||
        import.meta.env.VITE_NQ_DEV_TOOLS === '1' ||
        import.meta.env.VITE_NQ_PROBLEM_REVIEW === '1')
    ) {
      picture = (await import('../shared/pictures')).PICTURES[key];
    }
    if (key && !picture && !payload.image) throw new Error(`本編用の絵が未登録です ${key}`);
    const ids = payload.words.map((w) => w.id);
    const order = payload.shuffle ? shuffleIds(ids, `${ctx.question.id}:${Date.now()}`) : ids;
    const startedAt = performance.now();
    return new Promise((resolve) => {
      render(
        h(PictureWordView, {
          ctx,
          payload,
          pictureSrc: picture && toPictureUrl(picture),
          order,
          onDone: ({ score, attempts, timedOut, picks, answeredAt }) => {
            render(null, ctx.container);
            resolve({
              questionId: ctx.question.id,
              score,
              timeMs: Math.round((answeredAt ?? performance.now()) - startedAt),
              attempts,
              timedOut,
              detail: { picks, order },
            });
          },
        }),
        ctx.container,
      );
    });
  },
};
