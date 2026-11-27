import '../questions/renderers/shared/questions.css';
import dict from '../../content/i18n/ja.json';
import { setDictionary, t } from '../ui/i18n';
import { bundledFetchReader, loadContent } from '../core/content/loader';
import { canonicalUnitId } from '../core/learning/unitAliases';
import { assignedSkillForQuestion } from '../core/progression/subjectSkillAssignments';
import { assignedSkillLevel } from '../core/progression/assignedSkillTraining';
import { createNewGame } from '../core/state/newGame';
import { buildAskEnv, recordLearningResult } from '../scenes/shared/askEnv';
import { QuestionBank, MasteryStore, askById } from '../questions/engine';

setDictionary(dict);
const button = document.querySelector<HTMLButtonElement>('#next')!;
const message = document.querySelector<HTMLParagraphElement>('#message')!;
async function start() {
  const root = import.meta.env.BASE_URL + 'content';
  const content = await loadContent(bundledFetchReader(root));
  const { bank } = await QuestionBank.load(
    content.questionFilesByGrade!['1']!,
    bundledFetchReader(root, 'questions-g1-bundle.json'),
  );
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.settings.practiceUnlimitedTime = true;
  const math = bank.subject('sansu');
  const targets = ['sansu.g1.tashizan.0001', 'sansu.g1.hikizan.0001'];
  const training = 'math-training:sk-tashizan-giri';
  const markPerfect = (q: (typeof math)[number]) =>
    recordLearningResult(
      game,
      q,
      { questionId: q.id, score: 1, timeMs: 1, attempts: 1 },
      0,
      1,
      'review',
      undefined,
      bank,
    );
  math.filter((q) => canonicalUnitId(q.unit) === 'sansu.g1.legacy-math-1-1').forEach(markPerfect);
  markPerfect(
    math.find((q) => q.id !== targets[0] && assignedSkillForQuestion('sansu', q.id) === 'sk-tashizan-giri')!,
  );
  const env = buildAskEnv({
    host: document.querySelector('#host')!,
    gs: game,
    content,
    bank,
    mastery: new MasteryStore(game.learning.mastery),
    rng: { next: () => 0 },
    speak: () => {},
    getGame: () => game,
    practice: true,
    reason: 'review',
  });
  let stage = 0;
  message.textContent = t('additionTrial.intro');
  button.textContent = t('additionTrial.answer');
  button.disabled = false;
  button.onclick = async () => {
    if (stage === 2) {
      location.reload();
      return;
    }
    button.disabled = true;
    try {
      if (stage === 1) {
        const units = ['tashizan', 'hikizan', 'kuriagari-kurisagari'].map((x) => 'sansu.g1.' + x);
        math
          .filter(
            (q) =>
              units.includes(canonicalUnitId(q.unit)) &&
              q.id !== targets[1] &&
              !game.progress.counters['addition-perfect:' + q.id],
          )
          .forEach(markPerfect);
      }
      message.hidden = true;
      const result = await askById(env, targets[stage]!);
      message.hidden = false;
      if (result.score < 1) {
        message.textContent = t('additionTrial.retry');
        return;
      }
      if (stage === 0 && assignedSkillLevel(game.progress.counters[training] ?? 0) === 2) {
        message.textContent = t('additionTrial.grew');
        button.textContent = t('additionTrial.last');
        stage++;
      } else if (stage === 1 && game.player.skills.includes('sk-math-1-08')) {
        message.textContent = t('additionTrial.unlocked');
        button.textContent = t('additionTrial.restart');
        stage++;
      } else throw Error('progress');
    } catch {
      message.hidden = false;
      message.textContent = t('additionTrial.error');
    } finally {
      button.disabled = false;
    }
  };
}
void start().catch(() => {
  message.textContent = t('additionTrial.error');
  button.disabled = false;
  button.textContent = t('additionTrial.restart');
  button.onclick = () => location.reload();
});
