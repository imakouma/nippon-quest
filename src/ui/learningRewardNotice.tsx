import { render } from 'preact';
import type { LearningRewardReason } from '../core/progression/learningRewards';
import { t } from './i18n';
import { rewardBlocked, rewardPosition } from './learningRewardLayout';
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
  const game = layer.ownerDocument.getElementById('game-root');
  const observer = new MutationObserver(sync);
  let questions = 0;
  let remaining = DISPLAY_MS;
  let host: HTMLElement | undefined;
  let timer: number | undefined;
  let start = 0;
  let frame = 0;

  function stopClock() {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    remaining = Math.max(0, remaining - (performance.now() - start));
  }

  function hide() {
    stopClock();
    if (host) {
      window.cancelAnimationFrame(frame);
      render(null, host);
      host.remove();
      host = undefined;
    }
  }

  // カメラの回転や操作パッドの移動にも追従する。空きがない間は表示時間を使わない。
  function position() {
    if (!host) return;
    const slot = rewardPosition(layer, host);
    if (!slot) {
      host.style.visibility = 'hidden';
      stopClock();
    } else {
      host.style.top = slot.top;
      host.style.left = slot.left;
      host.style.visibility = '';
      if (timer === undefined) {
        start = performance.now();
        timer = window.setTimeout(() => {
          hide();
          pending.shift();
          remaining = DISPLAY_MS;
          sync();
        }, remaining);
      }
    }
    frame = window.requestAnimationFrame(position);
  }

  function sync() {
    // セーブを選び直したとき、前の冒険の通知を引き継がない。
    if (layer.querySelector('.nq-title-menu')) {
      hide();
      pending.length = 0;
      remaining = DISPLAY_MS;
    }
    if (!pending.length) {
      observer.disconnect();
      return;
    }
    if (questions || rewardBlocked(layer, game)) return hide();
    if (host) return;
    host = renderNotice(layer, pending[0]!);
    position();
  }

  return {
    add(reward: LearningRewardNotice) {
      if (!pending.length) {
        observer.observe(layer, { childList: true, subtree: true });
        observer.observe(layer.ownerDocument.body, { childList: true });
        if (game)
          observer.observe(game, { childList: true, subtree: true, attributeFilter: ['data-input-ready'] });
      }
      // 複数の技が同じ単元で一度に成長する。素材の獲得数は一度だけ知らせる。
      const { earned, reasons, skills = [] } = reward;
      if (earned || reasons.length) pending.push({ earned, reasons });
      for (let i = 0; i < skills.length; i += 2) {
        pending.push({ earned: 0, reasons: [], skills: skills.slice(i, i + 2) });
      }
      sync();
    },
    // 採点時の報酬も、前問から残った通知も、問題枠を閉じるまで表示時間を使わない。
    pause() {
      questions++;
      hide();
      return () => {
        questions--;
        sync();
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
