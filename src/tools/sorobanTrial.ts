import '../questions/renderers/shared/questions.css';
import dictionary from '../../content/i18n/ja.json';
import mathQuestions from '../../content/math-roadmap-questions.json';
import unlocks from '../../content/math-skill-prerequisites.json';
import { bundledFetchReader, fetchReader, loadContent } from '../core/content/loader';
import { assignedTrainingLevel, trainedAssignedSkill } from '../core/progression/assignedSkillTraining';
import { createNewGame } from '../core/state/newGame';
import { createRng } from '../core/rng';
import { askById, MasteryStore, QuestionBank } from '../questions/engine';
import { buildAskEnv, recordLearningResult } from '../scenes/shared/askEnv';
import { setDictionary, t, type I18nVars } from '../ui/i18n';
import { displayText } from '../ui/ruby';
import { createSpeaker } from '../ui/overlay';

const skillId = 'sk-math-3-04';
const finalQuestion = 'sansu.g3.curriculum.abacus-read-6';
const battleQuestion = 'sansu.g3.curriculum.abacus-read-23';
const next = document.querySelector<HTMLButtonElement>('#next')!;
const message = document.querySelector<HTMLElement>('#message')!;
const lesson = document.querySelector<HTMLElement>('#lesson')!;
const arena = document.querySelector<HTMLElement>('#app')!;
const guide = document.querySelector<HTMLElement>('#gauge-message')!;
setDictionary(dictionary);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') window.parent.postMessage({ type: 'nq-soroban-close' }, location.origin);
});
document.querySelector<HTMLButtonElement>('#restart')!.onclick = () => location.reload();

function trialText(key: string, vars?: I18nVars) {
  return displayText(t(key, vars));
}

function failed(error: unknown) {
  console.error('[soroban-trial]', error);
  arena.hidden = true;
  lesson.hidden = false;
  message.hidden = false;
  message.textContent = trialText('additionTrial.error');
  next.disabled = false;
  next.textContent = trialText('additionTrial.restart');
  next.onclick = () => location.reload();
}

async function start() {
  const base = import.meta.env.BASE_URL + 'content';
  const content = await loadContent(bundledFetchReader(base));
  const loadGrade = (grade: 2 | 3) =>
    QuestionBank.load(
      content.questionFilesByGrade![grade]!,
      bundledFetchReader(base, `questions-g${grade}-bundle.json`),
    );
  const { bank: lessonBank } = await loadGrade(3);
  let prerequisiteBank: QuestionBank | undefined;
  const state = createNewGame({ name: 'ハル', grade: 3 });
  state.settings.practiceUnlimitedTime = true;
  const skill = content.skills.get(skillId)!;
  const unit = 'sansu.g3.soroban';
  for (const required of [...unlocks[skillId], unit]) {
    for (const id of mathQuestions[required as keyof typeof mathQuestions]) {
      if (id === finalQuestion) continue;
      let q = lessonBank.get(id);
      if (!q) {
        // A partial grade 3 bundle can still recover the grade 2 prerequisites.
        prerequisiteBank ??= (await loadGrade(2)).bank;
        q = prerequisiteBank.get(id);
      }
      if (!q) throw new Error('Missing preparatory question: ' + id);
      recordLearningResult(state, q, { questionId: id, score: 1, timeMs: 1, attempts: 1 }, 0, 1, 'review');
    }
  }
  const before = assignedTrainingLevel(skill, state.progress.counters);
  if (!state.player.skills.includes(skillId) || before !== 1) throw new Error('Invalid trial skill setup');
  const env = buildAskEnv({
    host: document.querySelector('#host')!,
    gs: state,
    getGame: () => state,
    bank: lessonBank,
    content,
    mastery: new MasteryStore(state.learning.mastery),
    rng: createRng('soroban-trial'),
    speak: createSpeaker(),
    practice: true,
    reason: 'review',
  });
  message.textContent = trialText('sorobanTrial.intro', {
    level: before,
    done: mathQuestions[unit].length - 1,
    total: mathQuestions[unit].length,
  });
  next.textContent = trialText('additionTrial.last');
  next.disabled = false;
  next.onclick = async () => {
    next.disabled = true;
    message.hidden = true;
    try {
      const result = await askById(env, finalQuestion);
      message.hidden = false;
      if (result.score < 1) {
        message.textContent = trialText('additionTrial.retry');
      } else {
        const level = assignedTrainingLevel(skill, state.progress.counters);
        const stats = trainedAssignedSkill(skill, state.progress.counters);
        if (level !== before + 1) throw new Error('The final question did not raise the skill level');
        message.textContent = trialText('sorobanTrial.grew', {
          before,
          level,
          power: stats.power,
          accuracy: stats.accuracy ?? 100,
          cost: skill.costGauge,
        });
        next.textContent = trialText('sorobanTrial.fight');
        next.onclick = async () => {
          next.disabled = true;
          try {
            const { startSorobanBattle } = await import('./sorobanTrialBattle');
            const basics = mathQuestions['sansu.g1.legacy-math-1-1'].map((id) => lessonBank.get(id));
            let bank: QuestionBank;
            if (basics.every((q) => q !== undefined)) {
              bank = new QuestionBank();
              for (const question of basics) bank.add(question);
            } else {
              // A partial lesson load can still recover the basic questions at battle entry.
              ({ bank } = await QuestionBank.load(
                ['questions/sansu/g1/legacy-math-1-1/set-001.json'],
                fetchReader(base),
              ));
            }
            bank.add(lessonBank.get(battleQuestion)!);
            guide.textContent = trialText('sorobanTrial.ready', { n: skill.costGauge });
            lesson.hidden = true;
            arena.hidden = false;
            await startSorobanBattle(
              state,
              content,
              skill,
              bank,
              (before, cost, paid, gain, balance) => {
                guide.textContent = trialText('sorobanTrial.spent', { before, cost, paid, gain, balance });
              },
              () => {
                guide.textContent = trialText('sorobanTrial.ended');
              },
            );
          } catch (error) {
            failed(error);
          }
        };
      }
      next.disabled = false;
    } catch (error) {
      failed(error);
    }
  };
}
void start().catch(failed);
