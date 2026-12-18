import { commentFields, previewComment, recordMistakes, removeMistake, scoringItems, examFromEvaluations, evaluationPlan, sendEvaluations } from '../core.js';
import { test } from 'node:test';
import { boxPlotStats } from '../core.js';
import assert from 'node:assert/strict';
import { KEY_SCORES, navigationOptions, studentsFromInit, reportOptions, newExam, questions, totals, convertedTotals, sectionTotals, categoryTotals, examTotals, classStats, setScore, validateExam, csvExport } from '../core.js';

test('box plots include completed zeros, interpolate quartiles and separate outliers', () => {
  const score = scored => ({ scored, count: 2, answered: 2 });
  const partial = { ...score(100), answered: 1 };
  assert.equal(boxPlotStats([partial]), null);
  assert.deepEqual(boxPlotStats([score(0)]), { values: [0], low: 0, q1: 0, median: 0, q3: 0, high: 0 });
  assert.deepEqual(boxPlotStats([10, 2, 1, 0].map(score).concat(partial)),
    { values: [0, 1, 2, 10], low: 0, q1: 0.75, median: 1.5, q3: 4, high: 2 });
});

function sampleExam() {
  const exam = newExam();
  exam.categories = ['Taal', 'Cultuur'];
  exam.sections.push({ id: 's1', name: 'Taal', questions: [{ id: 'q1', max: 3, category: 'Taal' }] });
  return exam;
}

test('submission uses final converted marks in the selected classes, including zero and completed mistakes', () => {
  const exam = sampleExam();
  exam.sections[0].maxScore = 5;
  exam.sections.push({ id: 'm', name: 'Dictee', mode: 'mistakes', maxScore: 10, questions: [], date: '2026-03-01' });
  exam.scores = { a: { q1: 0, m: { done: false, deducted: 1 } }, b: { q1: 1, m: { done: true, deducted: 0 } }, c: { q1: 3 } };
  const plan = evaluationPlan(exam, [{ id: 'a' }, { id: 'b' }, { id: 'd' }], '2026-01-01', []);
  assert.deepEqual(plan[0].marks, [{ row: 'a', value: 0 }, { row: 'b', value: 2 }]);
  assert.deepEqual(plan[1].marks, [{ row: 'b', value: 10 }]);
  assert.equal(plan[0].date, '2026-01-01');
  assert.equal(plan[1].date, '2026-03-01');
});

test('group submission matches fresh cells by class and pupil and stops on conflicts or partial failure', async () => {
  const context = { teacher: 42, period: '7', course: { courseID: '4', ownerID: '8', modelID: '1', groupID: '2' },
    classes: [{ classID: '1', ownerID: '8' }, { classID: '2', ownerID: '9' }] };
  const item = { name: 'Test', date: '2026-01-01', max: 10, marks: [{ row: 'pupil_1_1', value: 0 }, { row: 'pupil_2_2', value: 4.5 }] };
  const header = { title: item.name, date: item.date, max: 10, courseID: 4, periodID: 7, public: 0, refID: 20, evaltype: 1 };
  const stream = [{ r: 'pupil_2_2', c: 20, v: '', p: [1, 0, 22, 9] }, { r: 'pupil_1_1', c: 20, v: '', p: [1, 0, 21, 8] }];
  const progress = { created: 0, saved: 0 }, grades = [];
  let created = false;
  const rpc = async (method, args) => {
    if (method === 'getSessionUser') return 42;
    if (method === 'getEvaluations') return { head: created ? [header] : [], details: { stream: created ? stream : [] } };
    if (method === 'saveEvaluation') { created = true; return { state: 1 }; }
    assert.equal(method, 'saveGrade');
    grades.push([args[1], args[2], args[9], args[10]]);
    return { savedState: grades.length === 1 ? 1 : 0 };
  };
  const submit = () => sendEvaluations([item], context, rpc, progress);
  await assert.rejects(submit(), /bevestigde/);
  assert.deepEqual(progress, { created: 1, saved: 1 });
  assert.deepEqual(grades, [['pupil_1_1', '0', '21', '8'], ['pupil_2_2', '4.5', '22', '9']]);
  await assert.rejects(submit(), /bestaat/);
  created = false;
  stream[0].v = '<div raw="0">0</div>';
  await assert.rejects(submit(), /leeg scoreveld/);
  assert.equal(grades.length, 2);
});

test('new exams are blank and uncategorized questions count without creating categories', () => {
  const exam = newExam();
  assert.deepEqual(exam.categories, []);
  assert.deepEqual(exam.sections, []);
  exam.sections.push({ id: 's', name: 'A', questions: [{ id: 'a', max: 3 }] });
  validateExam(exam);
  setScore(exam, 'test', 'a', 2);
  assert.equal(examTotals(exam, 'test').scored, 2);
  assert.equal(commentFields(exam).some(f => f.category !== undefined), false);
  assert.doesNotMatch(csvExport(exam, []), /Categorie:/);
  exam.sections[0].questions[0].category = 'Unknown';
  assert.throws(() => validateExam(exam), /categorie/);
});

test('subcategory requirements apply only to enabled sections and preserve legacy assignments', () => {
  const e = sampleExam();
  e.sections.push({ id: 'plain', name: 'B', useCategories: false, questions: [{ id: 'b', max: 1 }] });
  validateExam(e);
  assert.equal(e.sections[0].questions[0].category, 'Taal');
  e.sections[1].useCategories = true;
  assert.throws(() => validateExam(e), /subcategorie/);
  e.sections[1].questions[0].category = 'Taal';
  validateExam(e);
  e.sections[1].useCategories = false;
  assert.throws(() => validateExam(e), /subcategorie/);
});

test('mistake-only exams distinguish pending, full marks and completed zero', () => {
  const e = newExam();
  const section = { mode: 'mistakes', id: 's', name: 'Dictee', maxScore: 5, questions: [] };
  e.sections = [section];
  assert.deepEqual(scoringItems(validateExam(e)), [section]);
  assert.equal(examTotals(e, 'a').answered, 0);
  recordMistakes(e, 'a', section, 1.5);
  const template = { body: '{{Totaalscore}}/{{Totaalmaximum}}', fields: commentFields(e) };
  assert.ok(previewComment(e, { id: 'a' }, template).incomplete);
  recordMistakes(e, 'a', section);
  assert.equal(previewComment(e, { id: 'a' }, template).text, '3,5/5');
  assert.match(csvExport(e, [{id: 'a', name: 'A'}]), /"A";"1,5";"3,5";"5"/);
  recordMistakes(e, 'b', section);
  assert.equal(examTotals(e, 'b').scored, 5);
  recordMistakes(e, 'a', section, 3);
  recordMistakes(e, 'a', section, 1);
  recordMistakes(e, 'a', section);
  assert.equal(examTotals(e, 'a').scored, 0);
  assert.equal(examTotals(e, 'a').answered, 1);
  validateExam(JSON.parse(JSON.stringify(e)));
  section.maxScore = 4;
  assert.throws(() => validateExam(e), /aftrek/);
  delete section.maxScore;
  assert.throws(() => validateExam(e), /onderdeelmaximum/);
});

test('typed decimal deductions accumulate and survive validation without finishing a section', () => {
  const exam = newExam();
  const section = { mode: 'mistakes', id: 's', name: 'Dictee', maxScore: 15, questions: [] };
  exam.sections.push(section);
  for (const value of [0.1, 0.2, 10.25]) recordMistakes(exam, 'a', section, value);
  for (const value of [0, -1, Infinity, NaN, 0.00001]) assert.throws(() => recordMistakes(exam, 'a', section, value));
  const restored = validateExam(JSON.parse(JSON.stringify(exam)));
  assert.deepEqual(restored.scores.a.s, { deductions: [0.1, 0.2, 10.25], deducted: 10.55, done: false });
  assert.equal(examTotals(restored, 'a').scored, 4.45);
});

test('individual deductions preserve old totals, duplicates and the zero floor', () => {
  const e = newExam();
  const section = { mode: 'mistakes', id: 's', name: 'Dictee', maxScore: 4, questions: [] };
  e.sections = [section];
  e.scores.a = { s: { deducted: 1.5, done: true } };
  validateExam(e);
  assert.deepEqual(e.scores.a.s.deductions, [1.5]);
  recordMistakes(e, 'a', section, 1.5);
  recordMistakes(e, 'a', section, 2);
  const saved = e.scores.a.s;
  removeMistake(e, 'a', section, 1);
  assert.deepEqual(saved.deductions, [1.5, 1.5, 2]);
  assert.equal(examTotals(e, 'a').scored, 0.5);
  assert.equal(examTotals(e, 'a').pending, true);
  recordMistakes(e, 'a', section);
  removeMistake(e, 'a', section, 0);
  removeMistake(e, 'a', section, 0);
  assert.deepEqual(e.scores.a.s, { deductions: [], deducted: 0, done: true });
  e.scores.a.s.deductions = [-1];
  assert.throws(() => validateExam(e), /aftrek per fout/);
});

test('class statistics include completed zeros and exclude missing or partial results', () => {
  const complete = scored => ({ scored, answered: 2, count: 2 });
  const results = [{ scored: 8, answered: 1, count: 2 }, { scored: 0, answered: 0, count: 0 }];
  assert.deepEqual(classStats(results), { count: 0, average: null, median: null });
  results.push(complete(10), complete(0), complete(2));
  assert.deepEqual(classStats(results), { count: 3, average: 4, median: 2 });
  results.push(complete(7));
  assert.deepEqual(classStats(results), { count: 4, average: 4.75, median: 4.5 });
});

test('converted scores round upward to half points without floating point boundary errors', () => {
  const raw = { scored: 7, max: 12, answered: 3, count: 4 };
  assert.deepEqual(convertedTotals(raw, 10), { ...raw, scored: 6, max: 10 });
  assert.deepEqual(convertedTotals(raw), raw);
  for (const [scored, max, target, expected] of [[0, 3, 10, 0], [3, 3, 10, 10], [0.07, 0.1, 5, 3.5], [1.01, 10, 5, 1], [1, 3, 2, 1]]) {
    assert.equal(convertedTotals({ ...raw, scored, max }, target).scored, expected);
  }
});

test('section and category conversions stay independent and exam totals sum converted sections', () => {
  const e = sampleExam();
  e.sections = [
    { id: 's1', name: 'Deel 1', date: '2026-12-17', maxScore: 10, categoryMaxima: { Taal: 5 }, questions: [{ id: 'q1', category: 'Taal', max: 12 }] },
    { id: 's2', name: 'Deel 2', date: '2026-12-18', maxScore: 20, categoryMaxima: { Taal: 10 }, questions: [{ id: 'q2', category: 'Taal', max: 8 }] }
  ];
  setScore(e, 'alice', 'q1', 7); setScore(e, 'alice', 'q2', 3);
  validateExam(e);
  assert.equal(sectionTotals(e, 'alice', e.sections[0]).scored, 6);
  assert.equal(categoryTotals(e, 'alice', 'Taal', e.sections[0]).scored, 3);
  assert.equal(categoryTotals(e, 'alice', 'Taal', e.sections[1]).scored, 4);
  assert.deepEqual(examTotals(e, 'alice'), { scored: 13.5, max: 30, answered: 2, count: 2 });
  assert.deepEqual(examTotals(e, 'bob'), { scored: 0, max: 30, answered: 0, count: 2 });
  assert.equal(totals(e, 'alice').scored, 10);
  const restored = validateExam(JSON.parse(JSON.stringify(e)));
  assert.equal(restored.sections[1].date, '2026-12-18');
  assert.equal(categoryTotals(restored, 'alice', 'Taal', restored.sections[1]).max, 10);
  const csv = csvExport(e, [{ id: 'alice', name: 'Alice' }]);
  assert.ok(csv.includes('"6";"10";"2026-12-17";"7,5";"20";"2026-12-18"'));
  assert.ok(csv.includes('"3";"5";"4";"10";"13,5";"30"'));
});

test('optional dates and maxima validate and old exams retain their original totals', () => {
  const e = sampleExam(), s = e.sections[0];
  setScore(e, 'alice', s.questions[0].id, 1.25);
  assert.deepEqual(examTotals(e, 'alice'), totals(e, 'alice'));
  for (const value of [0, -1, 1.2, NaN, Infinity, '10', null]) {
    s.maxScore = value;
    assert.throws(() => validateExam(e));
    delete s.maxScore;
    s.categoryMaxima = { Taal: value };
    assert.throws(() => validateExam(e));
    delete s.categoryMaxima;
  }
  for (const date of ['2026-02-30', '2026-13-01', '17/12/2026', 123]) {
    s.date = date; assert.throws(() => validateExam(e));
  }
  s.date = '2028-02-29'; validateExam(e);
  s.date = ''; validateExam(e);
  s.categoryMaxima = { Unused: 5 }; assert.throws(() => validateExam(e));
});

test('category conversion uses only matching questions within the chosen section', () => {
  const e = sampleExam();
  e.sections = [{ id: 's', name: 'Gemengd', maxScore: 20, categoryMaxima: { Taal: 5, Cultuur: 10 }, questions: [
    { id: 'language', category: 'Taal', max: 4 }, { id: 'culture', category: 'Cultuur', max: 6 }
  ] }];
  setScore(e, 'alice', 'language', 2); setScore(e, 'alice', 'culture', 1);
  validateExam(e);
  assert.deepEqual(categoryTotals(e, 'alice', 'Taal', e.sections[0]), { scored: 2.5, max: 5, answered: 1, count: 1 });
  assert.deepEqual(categoryTotals(e, 'alice', 'Cultuur', e.sections[0]), { scored: 2, max: 10, answered: 1, count: 1 });
  assert.deepEqual(examTotals(e, 'alice'), { scored: 6, max: 20, answered: 2, count: 2 });
});

test('all seven exact AZERTY scores, zero, rejection and section/category totals', () => {
  assert.deepEqual(Object.values(KEY_SCORES), [.5, 1, 1.5, 2, 2.5, 3, 0]);
  const e = sampleExam(), q = questions(e)[0];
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
test('reports resolve a unique period without assuming matching IDs', () => {
  const periods = [{ id: 1, name: 'A', fullname: 'Winter' }, { id: 2, name: 'B', fullname: 'Winter' }];
  const reports = [{ id: 1, name: 'Rapport B', fullname: 'Winter' }, { id: 2, name: 'X', fullname: 'Winter' }];
  assert.deepEqual(reportOptions({ periods, reports }).slice(2).map(r => r.periodId), ['2', undefined]);
});
test('import matches full pupil keys and evaluation references and distinguishes blank, zero and full marks', () => {
  const head = [{ evaluationID: 1, refID: '9', title: 'A', max: 10, evaltype: 1 }];
  const roster = ['pupil_1_1', 'pupil_2_1', 'pupil_3_1', 'pupil_4_1'].map(id => ({ id }));
  const stream = [
    { r: 'pupil_1_1', c: 9, v: '<span raw="7.25">7,25&nbsp;</span>' },
    { r: 'pupil_1_1', c: 1, v: 5 }, { r: 'pupil_1_2', c: 9, v: 5 },
    { r: 'pupil_2_1', c: 9, v: 0 }, { r: 'pupil_3_1', c: 9, v: '10,0' },
    { r: 'pupil_4_1', c: 9, v: '<span raw="">0</span>' }, { r: 'clavg_1', c: 9, v: 6 }
  ];
  const exam = examFromEvaluations({ head, details: { stream } }, 'Test', '2', '4', roster);
  const id = exam.sections[0].id;
  assert.deepEqual(exam.scores, {
    pupil_1_1: { [id]: { done: true, deducted: 2.75, deductions: [2.75] } },
    pupil_2_1: { [id]: { done: true, deducted: 10, deductions: [10] } },
    pupil_3_1: { [id]: { done: true, deducted: 0, deductions: [] } }
  });
  assert.equal(examTotals(exam, 'pupil_1_1').scored, 7.25);
  assert.equal(examTotals(exam, 'pupil_4_1').answered, 0);
});
test('score columns fall back to evaluation and column IDs without guessing by order', () => {
  const head = [1, 2, 3].map(id => ({
    evaluationID: id, refID: id + 10, colID: 'col' + id, evaltype: 1, max: 10, title: 'Test'
  }));
  const stream = [{ c: 'col2', v: '<span raw=4.5>4,5</span>' }, { c: '1', v: '7' },
    { c: '13', v: '8' }, { c: '3', v: '1' }].map(cell => ({ ...cell, r: 'pupil_1_1' }));
  const exam = examFromEvaluations({ head, details: { stream } }, 'Test', '2', '4', [{id: 'pupil_1_1'}]);
  assert.deepEqual(exam.sections.map(s => sectionTotals(exam, 'pupil_1_1', s).scored), [7, 4.5, 8]);
});
test('evaluation import keeps only distinct point headings for the selected period and subject', () => {
  const item = { evaluationID: '1', title: '<b>Lezen</b>', short: 'L', date: '2026-12-02', max: '7.5', evaltype: '1', periodID: 2, courseID: 4 };
  const result = { head: [item, item, { ...item, evaluationID: 2, formula: 'sum' },
    { ...item, evaluationID: 3, periodID: 3 }, { ...item, evaluationID: 4, courseID: 7 }] };
  const e = examFromEvaluations(result, 'Winter', '2', '4');
  assert.deepEqual(e.scores, {});
  assert.deepEqual(e.categories, []);
  assert.deepEqual(e.sections, [{ id: e.sections[0].id, name: 'Lezen', abbreviation: 'L', maxScore: 7.5,
    date: '2026-12-02', mode: 'mistakes', useCategories: false, questions: [] }]);
  assert.equal(examFromEvaluations({ head: [] }, 'Winter', '2', '4'), null);
  assert.throws(() => examFromEvaluations({ head: [item, { ...item, evaluationID: 5, max: 0 }] }, 'Winter', '2', '4'), /maximum/);
});
test('definition changes cannot silently invalidate existing scores', () => {
  const e = sampleExam(), q = e.sections[0].questions[0]; setScore(e, 'alice', q.id, 3);
  q.max = 2; assert.throws(() => validateExam(e)); q.max = 3; assert.equal(validateExam(e), e);
  e.sections[0].questions.push({ ...q }); assert.throws(() => validateExam(e));
});
test('CSV preserves blanks versus zero, quotes names, marks incomplete totals and protects formulas', () => {
  const e = sampleExam(), q = questions(e)[0]; setScore(e, 'a', q.id, 0);
  const csv = csvExport(e, [{ id: 'a', name: '=Formula' }, { id: 'b', name: 'A;"B' }]);
  assert.ok(csv.startsWith('\uFEFF')); assert.ok(csv.includes("\"'=Formula\";\"0\""));
  assert.ok(csv.includes('"A;""B";""')); assert.ok(csv.includes('"Onvolledig"')); assert.ok(csv.includes('"Volledig"'));
});
test('legacy exams retain scores and categories without storing question text', () => {
  const e = sampleExam();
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
test('comments follow section IDs, distinguish repeated categories and flag missing results', () => {
  const exam = sampleExam();
  const student = { id: 'alice', name: '12. De Wit, Anne-Marie' };
  exam.sections.push({ id: 'reading', name: 'Lezen', questions: [{ id: 'read', category: 'Taal', max: 4 }] });
  const fields = commentFields(exam).filter(f => f.sectionId === 'reading' && f.category === 'Taal');
  const template = { fields, body: '{{Voornaam}} ' + fields.map(f => f.token).join('/') };
  assert.ok(previewComment(exam, student, template).incomplete);
  setScore(exam, student.id, 'read', 0);
  exam.sections.reverse();
  exam.sections[0].name = 'Lectuur';
  assert.deepEqual(previewComment(exam, student, template), { text: 'Anne-Marie 0/4', incomplete: false });
  exam.sections.shift();
  assert.ok(previewComment(exam, student, template).incomplete);
});
