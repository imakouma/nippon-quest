import { recordSubjectPerfect, type SkillChange } from '../../core/progression/subjectRoadmap';
/**
 * 問題エンジン（ask）に渡す環境を作る。バトルの「わざ」とフィールドの名所イベントで共通。
 * ゲーム本体は問題タイプを知らない（docs/01 §3.3）。ここも score しか見ない。
 */
import type { ContentIndex } from '../../core/content/loader';
import type { Settings } from '../../core/content/schemas';
import type { GameState } from '../../core/state/schema';
import {
  appendAttemptEvent,
  applyAttemptToConcepts,
  createAttemptEvent,
  nextAttemptSequence,
  questionLinksById,
  type AttemptEvent,
} from '../../core/learning';
import type { QuestionBase, QuestionQuery, QuestionResult } from '../../questions/contracts';
import { applyLearningRewards } from '../../core/progression/learningRewards';
import {
  ask,
  NoQuestionError,
  type AskEnv,
  type MasteryStore,
  type QuestionBank,
} from '../../questions/engine';

export interface AskEnvOptions {
  host: HTMLElement;
  gs: GameState;
  content: ContentIndex;
  bank: QuestionBank;
  mastery: MasteryStore;
  rng: { next(): number };
  speak: (text: string) => void;
  reason?: AttemptEvent['reason'];
  practice?: boolean;
  /** 長い処理中に別経路が GameState を差し替える場合、回答時点の最新版を返す。 */
  getGame: () => GameState;
}

/** 問題への回答で変わる学習状態と、その更新時刻を一度に記録する。 */
export function recordLearningResult(
  gs: GameState,
  question: QuestionBase,
  result: QuestionResult,
  presentedAt: number,
  answeredAt: number,
  reason: AttemptEvent['reason'] = 'unknown',
  wisdom?: Settings['learningWisdom'],
  changes?: SkillChange[],
): AttemptEvent {
  const event = createAttemptEvent({
    questionId: question.id,
    result,
    presentedAt,
    answeredAt,
    sequence: nextAttemptSequence(gs.learning.attempts),
    reason,
    appVersion: '0.1.0',
  });
  appendAttemptEvent(gs.learning.attempts, event);
  if (result.score < 1) (gs.learning.mistakeDates ??= {})[question.id] = answeredAt;
  if (result.score === 1) {
    const updated = recordSubjectPerfect(gs, question.subject, question.id);
    changes?.push(...updated);
  }
  const link = questionLinksById.get(question.id);
  if (link) gs.learning.conceptStates = applyAttemptToConcepts(gs.learning.conceptStates, event, link);
  if (wisdom && result.score >= wisdom.minScore) {
    gs.player.bonusWis = Math.min(
      wisdom.maxBonus,
      Math.round((gs.player.bonusWis + wisdom.perCorrect) * 100) / 100,
    );
  }
  gs.updatedAt = answeredAt;
  return event;
}

export function questionImageUrl(path: string): string {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/assets/${path}`;
}

export function buildAskEnv(o: AskEnvOptions): AskEnv {
  if (typeof o.getGame !== 'function') throw new TypeError('buildAskEnv requires getGame');
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const st = o.content.settings;
  return {
    bank: o.bank,
    mastery: o.mastery,
    rng: o.rng,
    host: o.host,
    assets: { image: questionImageUrl, audio: (p) => `${base}/assets/${p}` },
    speak: o.speak,
    playerGrade: o.gs.learning.grade,
    timeLimitSecByGrade: st.timeLimitSecByGrade,
    timeLimitScale: o.gs.settings.timeLimitScale,
    battleTiming: o.reason === 'battle',
    unlimitedTime: o.practice === true && o.gs.settings.practiceUnlimitedTime === true,
    recentWindow: st.recentQuestionWindow,
    weakUnitRatio: st.adaptiveWeakUnitRatio,
    recent: o.gs.learning.recent,
    mistakes: o.gs.learning.mistakes,
    onResult: (question, result, presentedAt) => {
      const answeredAt = Date.now();
      const game = o.getGame();
      const wasMistakeBeforeAnswer =
        game.learning.mistakes.includes(question.id) || o.gs.learning.mistakes.includes(question.id);
      const recordedMastery = o.mastery.toJSON();
      if (game.learning.mastery !== recordedMastery) {
        const unit = recordedMastery[question.unit];
        if (unit) game.learning.mastery[question.unit] = { ...unit };
      }
      if (game.learning.recent !== o.gs.learning.recent) {
        game.learning.recent.push(question.id);
        while (game.learning.recent.length > st.recentQuestionWindow) {
          game.learning.recent.shift();
        }
      }
      if (
        game.learning.mistakes !== o.gs.learning.mistakes &&
        result.score < 1 &&
        !game.learning.mistakes.includes(question.id)
      ) {
        game.learning.mistakes.push(question.id);
      }
      const changes: SkillChange[] = [];
      recordLearningResult(
        game,
        question,
        result,
        presentedAt,
        answeredAt,
        o.reason,
        st.learningWisdom,
        changes,
      );
      const rewarded = applyLearningRewards(game, {
        questionId: question.id,
        unit: question.unit,
        score: result.score,
        wasMistakeBeforeAnswer,
      });
      if (rewarded.state !== game) {
        game.inventory = rewarded.state.inventory;
        game.dex = rewarded.state.dex;
        game.learning.masteredRewardUnits = rewarded.state.learning.masteredRewardUnits;
        game.learning.correctedRewardQuestionIds = rewarded.state.learning.correctedRewardQuestionIds;
      }
      window.dispatchEvent(new CustomEvent('nq:learning-changed', { detail: game }));
      if (rewarded.earned > 0 || changes.length) {
        window.dispatchEvent(
          new CustomEvent('nq:learning-reward', {
            detail: {
              earned: rewarded.earned,
              reasons: rewarded.reasons,
              ...(changes.length
                ? {
                    skills: changes.map((change) => ({
                      ...change,
                      name: o.content.skills.get(change.id)!.name,
                    })),
                  }
                : {}),
            },
          }),
        );
      }
    },
  };
}

/**
 * イベント用：条件を少しずつゆるめた問い合わせの列。
 * content に書かれたタイプ（まだ作っていないタイプかもしれない）→ タイプ無し → タグ無し → 学年無し の順。
 */
export function relaxedQueries(q: QuestionQuery): QuestionQuery[] {
  const plain: QuestionQuery = { subject: q.subject, gradeRange: q.gradeRange };
  const queries = [q];
  if (q.type || q.units?.length || q.excludeIds?.length || q.preferUnits !== undefined) {
    queries.push({ ...plain, tags: q.tags });
  }
  if (q.tags?.length) queries.push(plain);
  if (q.gradeRange[0] !== 1 || q.gradeRange[1] !== 6) queries.push({ ...plain, gradeRange: [1, 6] });
  return queries;
}

/** 出せる問題が見つかるまで順に試して score を返す。どれも無ければ null */
export async function askFirst(env: AskEnv, queries: QuestionQuery[]): Promise<number | null> {
  for (const q of queries) {
    try {
      return (await ask(env, q)).score;
    } catch (e) {
      if (!(e instanceof NoQuestionError)) throw e;
    }
  }
  return null;
}
