// Read-only compatibility check. Never prints identities, cookies or request bodies.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { navigationOptions, studentsFromInit, reportOptions, examFromEvaluations } from '../core.js';

const path = process.argv[2];
if (!path) throw new Error('Usage: node tests/har.mjs path/to/capture.har');
const har = JSON.parse((await fs.readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const calls = har.log.entries.filter(e => new URL(e.request.url).pathname === '/modules/Skore/backend/gradebook/rpc.php').map(e => ({
  method: new URLSearchParams(e.request.postData?.text).get('rpc_method'),
  params: JSON.parse(new URLSearchParams(e.request.postData?.text).get('rpc_params') || '[]'),
  result: JSON.parse(e.response.content.text).result
}));
const nav = calls.find(c => c.method === 'getNavigation'); assert.ok(nav);
const options = navigationOptions(nav.result); assert.ok(options.length > 0);
let inits = 0, pupils = 0;
for (const call of calls.filter(c => c.method === 'init')) {
  const [courses, owners, , groupPath] = call.params;
  const matches = options.filter(o => courses.includes(o.courseID) && owners.includes(o.ownerID) && groupPath[0] === o.modelID && groupPath[1] === o.groupID);
  assert.ok(matches.length, 'Every observed init must be reachable through the navigation adapter');
  assert.ok(reportOptions(call.result).length);
  for (const match of matches) { const list = studentsFromInit(call.result, match.classID); assert.ok(list.length); pupils += list.length; }
  inits++;
}
assert.ok(inits);
let sections = 0, importedScores = 0, roster = [];
for (const call of calls) {
  if (call.method === 'init') roster = call.result.left_0.rowHeader.sort.filter(id => /^pupil_/.test(id)).map(id => ({ id }));
  if (call.method !== 'getEvaluations') continue;
  try {
    const exam = examFromEvaluations(call.result, 'Test', call.params[0], call.params[2][0], roster);
    sections += exam?.sections.length ?? 0;
    for (const scores of Object.values(exam?.scores ?? {})) {
      for (const entry of Object.values(scores)) {
        assert.ok(entry.done && entry.deductions.length <= 1);
        importedScores++;
      }
    }
  } catch { throw new Error('Evaluation heading validation failed.'); }
}
console.log(`Validated ${sections} evaluation sections and ${importedScores} scores offline.`);
console.log(`HAR compatibility passed: ${options.length} class/subject choices; ${inits} captured class loads; ${pupils} pupil rows checked. No HAR data copied into the extension.`);
