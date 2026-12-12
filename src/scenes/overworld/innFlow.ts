import { addProgressValue } from '../../shared/safeInteger';
import { INN_PRICE, innRest } from '../../core/progression/town';
import type { GameState } from '../../core/state/schema';
import type { QuestionBank } from '../../questions/engine';
import type { DialogueLine } from '../../ui/dialogue';
import { t } from '../../ui/i18n';
import { buildReviewQueue } from './reviewQueue';

interface InnStayOptions {
  getGame: () => GameState | undefined;
  persist: (game: GameState) => Promise<void>;
  max: (game: GameState) => { hp: number; mp: number };
  inn: { map: string; x: number; y: number };
  reviewed: number;
  /** 宿代の上書き（0＝無料宿泊）。省略時は通常料金 INN_PRICE。 */
  price?: number;
  onFree: () => Promise<void>;
}

/** 宿泊結果を先に保存し、その後の案内中に入る状態更新を失わない。 */
export async function commitInnStay(options: InnStayOptions): Promise<GameState | null> {
  const current = options.getGame();
  if (!current) return null;
  const { state, paid } = innRest(current, options.max(current), options.inn, options.price);
  if (options.reviewed) {
    state.player.gold = addProgressValue(state.player.gold, options.reviewed * 5);
    state.updatedAt = Date.now();
  }
  await options.persist(state);
  if (!paid) await options.onFree();
  return state;
}

/** やどやの会話フローが Scene に頼むこと。 */
export interface InnTalkRuntime {
  gs: () => GameState | undefined;
  bank: () => QuestionBank | undefined;
  choose: (lines: DialogueLine[], choices: string[]) => Promise<number>;
  talk: (lines: DialogueLine[]) => Promise<void>;
  /** まちがい復習をして、なおした数を返す */
  reviewMistakes: (speaker: string, bank: QuestionBank | undefined) => Promise<number>;
  /** チャレンジ問題を1問出す。正解=true／間違い=false／出題できなければ null */
  quizChallenge: () => Promise<boolean | null>;
  /** 宿泊を確定して保存する（price 0＝無料宿泊、undefined＝通常料金） */
  stay: (
    reviewed: number,
    price: number | undefined,
    onFree: () => Promise<void>,
  ) => Promise<GameState | null>;
  /** 宿泊後の休む演出（フェード・効果音・HUD再描画） */
  restScene: () => Promise<void>;
}

/** やどや：泊まる／問題に正解で無料／復習 の選択ループと、宿泊後の案内。 */
export async function runInnTalk(
  runtime: InnTalkRuntime,
  speaker: string,
  lines: DialogueLine[],
  loadArchive?: () => Promise<QuestionBank>,
): Promise<void> {
  let archive: Promise<QuestionBank | undefined> | undefined;
  let canQuiz = !!runtime.bank();
  let reviewed = 0;
  let stayed: GameState | null = null;
  let promptLines = lines;
  while (!stayed) {
    const game = runtime.gs();
    if (!game) return;
    const bank = runtime.bank();
    if (bank && loadArchive && game.learning.mistakes.some((id) => !bank.get(id))) {
      archive ??= loadArchive().catch(() => undefined);
    }
    const reviewBank = (await archive) ?? bank;
    const canReview = buildReviewQueue(game, reviewBank, Date.now()).length > 0;
    const choices = [
      t('field.townInnStay'),
      ...(canQuiz ? [t('field.townInnQuiz')] : []),
      ...(canReview ? [t('field.townInnReview')] : []),
      t('ui.cancel'),
    ];
    const choice = await runtime.choose(
      [...promptLines, { speaker, text: t('field.townInnAsk', { price: INN_PRICE }) }],
      choices,
    );
    promptLines = [];
    if (choice < 0 || choice === choices.length - 1) {
      await runtime.talk([{ speaker, text: t('field.townLater') }]);
      return;
    }
    if (canQuiz && choice === 1) {
      await runtime.talk([{ speaker, text: t('field.townInnQuizStart') }]);
      const correct = await runtime.quizChallenge();
      if (!correct) {
        canQuiz = false;
        const message = correct === null ? 'field.townInnQuizNone' : 'field.townInnQuizWrong';
        await runtime.talk([{ speaker, text: t(message) }]);
        continue;
      }
      const freeStay = await runtime.stay(0, 0, () =>
        runtime.talk([{ speaker, text: t('field.townInnQuizCorrect') }]),
      );
      if (!freeStay) return;
      stayed = freeStay;
      continue;
    }
    if (canReview && choice === choices.length - 2) {
      reviewed = await runtime.reviewMistakes(speaker, reviewBank);
    }
    const paidStay = await runtime.stay(reviewed, undefined, () =>
      runtime.talk([{ speaker, text: t('field.townInnFree') }]),
    );
    if (!paidStay) return;
    stayed = paidStay;
  }
  await runtime.restScene();
  await runtime.talk([
    { speaker, text: t('field.townInnRested') },
    ...(reviewed > 0 ? [{ speaker, text: t('field.townInnReviewBonus', { n: reviewed * 5 }) }] : []),
    { speaker, text: t('field.townInnSaved') },
  ]);
}
