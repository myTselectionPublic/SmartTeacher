// Offline compatibility check. Block all browser requests and print only aggregate counts.
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { smartschoolRpc } from '../bridge.js';

const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const entries = JSON.parse((await fs.readFile(process.argv[2], 'utf8')).replace(/^\uFEFF/, '')).log.entries;
const method = entry => new URLSearchParams(entry.request.postData?.text).get('rpc_method');
const captured = name => entries.find(e => method(e) === name && new URL(e.request.url).searchParams.get('module') === 'LVS');
const detail = captured('getClassDetail');
const args = JSON.parse(new URLSearchParams(detail.request.postData.text).get('rpc_params'));
const dashboard = entries.find(e => {
  const q = new URL(e.request.url).searchParams;
  return q.get('file') === 'classcouncil_dash' && q.get('scID') === String(args[2]);
});
const browser = await puppeteer.launch({ executablePath: process.env.BROWSER_PATH, headless: true });
try {
  const page = await browser.newPage();
  await page.setOfflineMode(true);
  const result = await page.evaluate(async (source, responses, args) => {
    const origin = 'https://test.smartschool.be';
    const offline = async (url, options) => {
      const method = options.body?.get('rpc_method');
      if (!method) return { ok: true, text: async () => responses.dashboard };
      if (method === 'getClassDetail' && options.body.get('rpc_params') !== JSON.stringify(args)) throw new Error('Parameter mismatch');
      return { ok: true, json: async () => JSON.parse(responses[method]) };
    };
    const rpc = new Function('location', 'fetch', 'return (' + source + ')')(
      { protocol: 'https:', hostname: 'test.smartschool.be', origin }, offline);
    const classID = String(args[2]);
    const list = await rpc('councilReports', [classID], 1, origin);
    const report = list.result?.reports.find(r => 'rep_' + r.id === args[0]);
    if (!report) throw new Error('Missing report');
    const data = await rpc('councilDetail', [classID, list.result.lvsID, report.id, report.kind, report.flag], 1, origin);
    if (!data.ok) throw new Error('Could not parse class detail');
    const { pupils, columns, summaries } = data.result;
    const expected = JSON.parse(responses.students).result[0];
    if (!columns.length || pupils.length !== expected.length || !expected.every(student => pupils.some(
      p => p.uid === String(student.userID) && p.name === student.name && Object.keys(p.scores).length === columns.length)))
      throw new Error('Pupil or column mapping mismatch');
    return { reports: list.result.reports.length, pupils: pupils.length, columns: columns.length, summaries: summaries.length };
  }, smartschoolRpc.toString(), {
    dashboard: dashboard.response.content.text, getReports: captured('getReports').response.content.text,
    getClassDetail: detail.response.content.text, students: captured('getStudents').response.content.text
  }, args);
  console.log('Offline Klassenraad check passed', result);
} finally { await browser.close(); }
