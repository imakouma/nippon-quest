import { render } from 'preact';
import type { LearningRewardReason } from '../core/progression/learningRewards';
import { t } from './i18n';
import { RubyLabel } from './RubyLabel';

export interface LearningRewardNotice {
  skills?: { name: string; level: number; learned: boolean }[];
  earned: number;
  reasons: LearningRewardReason[];
}

const DISPLAY_MS = 4_000;
const queues = new WeakMap<HTMLElement, ReturnType<typeof createQueue>>();

function renderNotice(layer: HTMLElement, reward: LearningRewardNotice) {
  const host = document.createElement('aside');
  host.className = 'nq-win nq-learning-reward';
  host.setAttribute('role', 'status');
  host.setAttribute('aria-live', 'polite');
  host.setAttribute('aria-atomic', 'true');
  layer.append(host);
  const lines = [
    ...reward.reasons.map((reason) => t(`field.learningRewardReason.${reason}`)),
    ...(reward.earned ? [t('field.learningRewardGained', { n: reward.earned })] : []),
    ...(reward.skills ?? []).map((skill) =>
      t(skill.learned ? 'field.roadmapLearnedSkill' : 'field.roadmapSkillGrew', {
        name: skill.name,
        level: skill.level,
      }),
    ),
  ];
  render(<RubyLabel text={lines.join('\n')} as="p" />, host);
  return host;
}

function createQueue(layer: HTMLElement) {
  const pending: LearningRewardNotice[] = [];
  let questions = 0;
  let remaining = DISPLAY_MS;
  let hide: (() => void) | undefined;

  function showNext() {
    if (questions || hide || !pending.length) return;
    const host = renderNotice(layer, pending[0]!);
    const start = performance.now();
    const timer = window.setTimeout(() => {
      hide?.();
      pending.shift();
      remaining = DISPLAY_MS;
      showNext();
    }, remaining);
    hide = () => {
      window.clearTimeout(timer);
      remaining = Math.max(0, remaining - (performance.now() - start));
      render(null, host);
      host.remove();
      hide = undefined;
    };
  }

  return {
    add(reward: LearningRewardNotice) {
      pending.push(reward);
      showNext();
    },
    // 採点時の報酬も、前問から残った通知も、問題枠を閉じるまで表示時間を使わない。
    pause() {
      questions++;
      hide?.();
      return () => {
        questions--;
        showNext();
      };
    },
  };
}

function queueFor(layer: HTMLElement) {
  let queue = queues.get(layer);
  if (!queue) {
    queue = createQueue(layer);
    queues.set(layer, queue);
  }
  return queue;
}

export function showLearningRewardNotice(layer: HTMLElement, reward: LearningRewardNotice): void {
  queueFor(layer).add(reward);
}

export function pauseLearningRewardNotices(layer: HTMLElement): () => void {
  return queueFor(layer).pause();
}
