import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY_SCORES, navigationOptions, studentsFromInit, reportOptions, newExam, questions, totals, setScore, validateExam, csvExport } from '../core.js';

test('all seven exact AZERTY scores, zero, rejection and section/category totals', () => {
  assert.deepEqual(Object.values(KEY_SCORES), [.5, 1, 1.5, 2, 2.5, 3, 0]);
  const e = newExam(), q = questions(e)[0];
  e.sections.push({ id: 'lecture', name: 'Lectuur', questions: [{ id: 'q2', label: 'Vertaling', max: 2, category: 'Taal' }] });
  setScore(e, 'alice', q.id, .5); setScore(e, 'alice', 'q2', 0);
  assert.deepEqual(totals(e, 'alice'), { scored: .5, max: 5, answered: 2, count: 2 });
  assert.equal(totals(e, 'alice', q => q.category === 'Taal').max, 5);
  assert.equal(totals(e, 'alice', q => q.sectionId === 'lecture').answered, 1);
  for (const invalid of [-1, 2.5, NaN, Infinity]) assert.throws(() => setScore(e, 'alice', 'q2', invalid));
  assert.equal(totals(e, 'bob').answered, 0);
});
test('navigation handles duplicate group links and class leaves', () => {
  const data = [{ coursename: 'Latijn', data: { classID: '10', groupID: '20', modelID: '30', courseID: '40', ownerID: '50' } }];
  const result = navigationOptions({ navigation: [{ raw: 'Vijfde jaar', children: [{ raw: 'Groep', data, children: [{ raw: '5LA', crum: { path: 'Vijfde jaar&#187;Groep&#187;5LA' }, data }] }] }] });
  assert.equal(result.length, 1); assert.equal(result[0].className, '5LA'); assert.equal(result[0].direction, 'Groep');
});
test('pupil rows preserve Smartschool ordering and exclude other classes and averages', () => {
  const data = { left_0: { rowHeader: { sort: ['clavg_10', 'pupil_2_10', 'pupil_1_11', 'pupil_3_10'] }, stream: [{ r: 'pupil_3_10', v: '<span>2. Student B</span>' }, { r: 'pupil_2_10', v: '<span>1. Student A</span>' }, { r: 'pupil_1_11', v: 'Other class' }, { r: 'clavg_10', v: 'Average' }] } };
  assert.deepEqual(studentsFromInit(data, '10').map(s => s.name), ['1. Student A', '2. Student B']);
  assert.throws(() => studentsFromInit({}, '10'));
});
test('reports and periods remain distinct even when IDs coincide', () => {
  assert.deepEqual(reportOptions({ periods: [{ id: '1', name: 'ST1' }], reports: [{ id: '1', name: 'ST1 rapport' }] }).map(r => r.id), ['period:1', 'report:1']);
});
test('definition changes cannot silently invalidate existing scores', () => {
  const e = newExam(), q = e.sections[0].questions[0]; setScore(e, 'alice', q.id, 3);
  q.max = 2; assert.throws(() => validateExam(e)); q.max = 3; assert.equal(validateExam(e), e);
  e.sections[0].questions.push({ ...q }); assert.throws(() => validateExam(e));
});
test('CSV preserves blanks versus zero, quotes names, marks incomplete totals and protects formulas', () => {
  const e = newExam(), q = questions(e)[0]; setScore(e, 'a', q.id, 0);
  const csv = csvExport(e, [{ id: 'a', name: '=Formula' }, { id: 'b', name: 'A;"B' }]);
  assert.ok(csv.startsWith('\uFEFF')); assert.ok(csv.includes("\"'=Formula\";\"0\""));
  assert.ok(csv.includes('"A;""B";""')); assert.ok(csv.includes('"Onvolledig"')); assert.ok(csv.includes('"Volledig"'));
});
test('legacy exams retain scores and categories without storing question text', () => {
  const e = newExam();
  delete e.categories;
  const q = e.sections[0].questions[0];
  q.label = 'Old text';
  q.category = 'Vertaling';
  setScore(e, 'alice', q.id, 2);
  validateExam(e);
  assert.deepEqual(e.categories, ['Vertaling']);
  assert.equal('label' in q, false);
  assert.equal(totals(e, 'alice').scored, 2);
  assert.ok(csvExport(e, []).includes('Taal / 1 (/3)'));
});
