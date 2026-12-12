import type { QuestionBase } from '../contracts';
import { stripRuby } from '../../ui/ruby';

export function questionTimeLimitMs(
  question: QuestionBase,
  defaultSeconds: number,
  battle: boolean,
  unlimited: boolean,
  scale = 1,
): number {
  if (unlimited) return 0;
  const msPerSecond = 1000 * scale;
  if (question.timeLimitSec !== undefined) return question.timeLimitSec * msPerSecond;
  if (!battle || question.subject !== 'sansu' || question.grade > 3) return defaultSeconds * msPerSecond;
  const payload =
    question.payload && typeof question.payload === 'object'
      ? (question.payload as Record<string, unknown>)
      : {};
  const prompt = typeof payload.prompt === 'string' ? payload.prompt : '';
  const template = typeof payload.template === 'string' ? payload.template : '';
  const textLength = (text: string) => stripRuby(text.replace(/\{\{INPUT\}\}|\s+/g, ''), 'kana').length;
  const length = Math.max(textLength(prompt), textLength(template));
  const inputs = Array.isArray(payload.answers) ? payload.answers.length : 1;
  return (
    (defaultSeconds + Math.ceil(Math.max(0, length - 30) / 10) * 2 + Math.max(0, inputs - 1) * 5) *
    msPerSecond
  );
}
