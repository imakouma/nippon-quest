import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import mathQuestions from '../../content/math-roadmap-questions.json';
import otherQuestions from '../../content/subject-roadmap-questions.json';
import { buildAtlasLinks, type AtlasLink } from '../../scripts/roadmap-atlas-links';
import { assignedSkillForQuestion } from '../../src/core/progression/subjectSkillAssignments';
import { subjectSkillRows } from '../../src/core/progression/subjectSkillRows';

function skill(id: string, requires: string[], levels: string[][] = []) {
  return { id, requires, levels };
}

const units = {
  start: { before: [] },
  a: { before: ['start'] },
  b: { before: ['a'] },
  c: { before: ['start'] },
  d: { before: ['start'] },
};

test('技の習得前から必要な単元と、同時習得・順不同の技からは成長線を作らない', () => {
  const skills = [
    skill('first', ['a'], [['a'], ['b']]),
    skill('same', ['a'], [['a']]),
    skill('parallel', ['c'], [['b']]),
    skill('both', ['a', 'c']),
    skill('later', ['b']),
  ];
  expect(buildAtlasLinks(skills, units, {})).toEqual([{ from: 'first', to: 'later', kind: 'growth' }]);
});

test('従来の代表線は最多問題数・同数の教材順を保ち、複数単元の得点を合算する', () => {
  const skills = [
    skill('first', []),
    skill('tied', []),
    skill('combined', []),
    skill('last', []),
    skill('next', ['a', 'b', 'c', 'd']),
  ];
  const weights = { a: { first: 3, tied: 3 }, b: { combined: 2 }, c: { combined: 2 }, d: { last: 3 } };
  expect(buildAtlasLinks(skills, units, weights)).toEqual([
    { from: 'combined', to: 'next', kind: 'question' },
    { from: 'first', to: 'next', kind: 'question' },
    { from: 'last', to: 'next', kind: 'question' },
  ]);
});

test('成長線だけで同じ先に到達するときは新規直通線だけを省き、既存の代表線は残す', () => {
  const first = skill('first', ['start'], [['a'], ['b']]);
  const middle = skill('middle', ['a'], [['b']]);
  const end = skill('end', ['b']);
  const skills = [first, middle, end];
  const step1 = { from: first.id, to: middle.id, kind: 'growth' };
  const step2 = { from: middle.id, to: end.id, kind: 'growth' };
  const direct = { from: first.id, to: end.id, kind: 'growth' };
  expect(buildAtlasLinks(skills, units, {})).toEqual([step1, step2]);
  expect(buildAtlasLinks(skills, units, { b: { first: 5 } })).toEqual([step1, direct, step2]);
  expect(buildAtlasLinks([first, skill('middle', ['a']), end], units, { b: { middle: 5 } })).toEqual([
    step1,
    { ...step2, kind: 'question' },
    direct,
  ]);
});

test('全教科の配信データを本編の問題割当で再現し、たしざんぎりとくくラッシュの成長先を確認する', () => {
  const atlas: {
    atlasSubjects: Record<
      string,
      {
        units: Parameters<typeof buildAtlasLinks>[1];
        skills: Parameters<typeof buildAtlasLinks>[0];
        links: AtlasLink[];
      }
    >;
  } = runInNewContext(
    readFileSync(new URL('../../public/learning-atlas/atlas-subject-data.js', import.meta.url), 'utf8') +
      ';window',
    { window: {} },
  );
  const questions: Record<string, string[]> = { ...otherQuestions, ...mathQuestions };
  expect(Object.keys(atlas.atlasSubjects).sort()).toEqual([
    'eigo',
    'kokugo',
    'rika',
    'sansu',
    'seikatsu',
    'shakai',
  ]);
  for (const [subject] of subjectSkillRows) {
    const { units, skills, links } = atlas.atlasSubjects[subject]!;
    const weights: Record<string, Record<string, number>> = {};
    for (const unit of Object.keys(units)) {
      const counts: Record<string, number> = {};
      for (const id of questions[unit] ?? []) {
        const assigned = assignedSkillForQuestion(subject, id);
        if (assigned) counts[assigned] = (counts[assigned] ?? 0) + 1;
      }
      weights[unit] = counts;
    }
    expect(buildAtlasLinks(skills, units, weights), subject).toEqual(links);
  }
  expect(atlas.atlasSubjects.sansu!.links).toEqual(
    expect.arrayContaining([
      { from: 'sk-tashizan-giri', to: 'sk-math-1-08', kind: 'growth' },
      { from: 'sk-kuku-rush', to: 'sk-math-3-03', kind: 'growth' },
      { from: 'sk-math-5-12', to: 'sk-math-6-10', kind: 'question' },
    ]),
  );
});
