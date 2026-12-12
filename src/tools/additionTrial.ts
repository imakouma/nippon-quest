import '../questions/renderers/shared/questions.css';
import dict from '../../content/i18n/ja.json';
import { setDictionary, t } from '../ui/i18n';
import { bundledFetchReader, loadContent } from '../core/content/loader';
import unitQuestions from '../../content/math-roadmap-questions.json';
import { assignedTrainingLevel } from '../core/progression/assignedSkillTraining';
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
  const targets = ['sansu.g1.tashizan.0001', 'sansu.g1.kuriagari-kurisagari.0001'];
  const skill = content.skills.get('sk-tashizan-giri')!;
  const dance = content.skills.get('sk-math-1-08')!;
  const math = new Map(bank.subject('sansu').map((q) => [q.id, q]));
  function prepareUnit(unit: keyof typeof unitQuestions, except?: string) {
    for (const id of unitQuestions[unit]) {
      if (id === except || game.progress.counters['addition-perfect:' + id]) continue;
      recordLearningResult(
        game,
        math.get(id)!,
        { questionId: id, score: 1, timeMs: 1, attempts: 1 },
        0,
        1,
        'review',
      );
    }
  }
  prepareUnit('sansu.g1.legacy-math-1-1');
  prepareUnit('sansu.g1.tashizan', targets[0]);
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
        prepareUnit('sansu.g1.kazu-20');
        prepareUnit('sansu.g1.hikizan');
        prepareUnit('sansu.g1.kuriagari-kurisagari', targets[1]);
      }
      message.hidden = true;
      const result = await askById(env, targets[stage]!);
      message.hidden = false;
      if (result.score < 1) {
        message.textContent = t('additionTrial.retry');
        return;
      }
      if (
        stage === 0 &&
        assignedTrainingLevel(skill, game.progress.counters) === 2 &&
        game.player.skills.includes(dance.id)
      ) {
        message.textContent = t('additionTrial.grew');
        button.textContent = t('additionTrial.last');
        stage++;
      } else if (
        stage === 1 &&
        assignedTrainingLevel(skill, game.progress.counters) === 4 &&
        game.player.skills.includes(dance.id)
      ) {
        message.textContent = t('additionTrial.finished', {
          level: assignedTrainingLevel(dance, game.progress.counters),
        });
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
