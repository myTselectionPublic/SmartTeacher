import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commentFields, newExam, previewComment } from '../core.js';
import { readingText, commentPlan } from '../comments.js';

test('report preview checks course cells, report, length, existing feedback and unresolved fields', () => {
  const pupil = { id: 'pupil_7_1', classID: '1', name: 'Test' };
  const data = { length: 4, cells: [{ r: pupil.id, p: [1, 23], v: '<div tooltip="b2xk"></div>' }] };
  const plan = (body, report = '23') => commentPlan(newExam(), [pupil], { fields: [], body }, report, data)[0];
  assert.equal(plan('{{Voornaam}}').existing, true);
  assert.equal(plan('{{Voornaam}}').skip, '');
  assert.match(plan('Hallo').skip, /Te lang/);
  assert.match(plan('{{score}}').skip, /Onvolledig/);
  assert.match(plan('Test', '24').skip, /rapportveld/);
  data.cells.push(data.cells[0]);
  assert.match(plan('Test').skip, /rapportveld/);
});

test('comment totals use converted section scores and wait for complete grading', () => {
  const exam = newExam();
  exam.sections.push({ id: 'a', name: 'A', maxScore: 10, questions: [{ id: 'q1', max: 3, category: 'Taal' }] });
  exam.sections.push({ id: 'b', name: 'B', questions: [{ id: 'q2', max: 5, category: 'Taal' }] });
  const template = { body: '{{Totaalscore}}/{{Totaalmaximum}}', fields: commentFields(exam) };
  const student = { id: 'test' };
  exam.scores.test = { [exam.sections[0].questions[0].id]: 1 };
  assert.deepEqual(previewComment(exam, student, template), { text: '{{Totaalscore}}/15', incomplete: true });
  exam.scores.test.q2 = 2;
  assert.deepEqual(previewComment(exam, student, template), { text: '5,5/15', incomplete: false });
});

test('Dutch speech pronounces complete scores without rewriting dates', () => {
  assert.equal(readingText('Op 12/06/2026 behaalde je 16/20 en 8,5 / 10.'),
    'Op 12/06/2026 behaalde je zestien op twintig en acht komma vijf op tien.');
  assert.equal(readingText('22/30, 43/50 en 0/100'),
    'tweeëntwintig op dertig, drieënveertig op vijftig en nul op honderd');
});
