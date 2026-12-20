import { createRequire } from 'node:module';
import path from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const root = path.resolve(import.meta.dirname, '..');
const browser = await puppeteer.launch({
  executablePath: process.env.BROWSER_PATH, headless: true,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`, '--no-first-run']
});
try {
  const worker = await browser.waitForTarget(t => t.type() === 'service_worker' && t.url().endsWith('/background.js'), { timeout: 15000 });
  const appUrl = worker.url().replace(/background\.js$/, 'app.html?demo=1');
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(appUrl); await page.waitForSelector('.question.active');
  assert.equal(await page.evaluate(() => chrome.runtime.getManifest().manifest_version), 3);
  assert.equal(await page.$$eval('.student', els => els.length), 5);
  const permissions = await page.evaluate(() => new Promise(resolve => chrome.permissions.getAll(resolve)));
  assert.deepEqual(permissions.permissions.sort(), ['scripting', 'storage']);
  assert.deepEqual(permissions.origins.sort(), ['https://*.smartschool.be/*', 'https://*.smartschool.nl/*']);
  async function waitTitle(title) {
    let current;
    for (let i = 0; i < 40; i++) {
      current = await page.evaluate(() => chrome.action.getTitle({}));
      if (current.endsWith(title)) {
        const colors = await page.evaluate(async () => {
          const href = document.querySelector('link[rel=icon]')?.href;
          if (!href) return null;
          const img = await createImageBitmap(await (await fetch(href)).blob());
          const ctx = new OffscreenCanvas(32, 32).getContext('2d');
          ctx.drawImage(img, 0, 0);
          return [1, 6].map(x => Array.from(ctx.getImageData(x, 16, 1, 1).data).slice(0, 3));
        });
        const orange = [255,82,14], gray = [132,136,142];
        const expected = title === 'Geen Smartschool-tab' ? [gray,gray] :
          title === 'niet verbonden' ? [orange,orange] : [[0,104,238],orange];
        if (JSON.stringify(colors) === JSON.stringify(expected)) {
          console.log('Verified favicon', title);
          return;
        }
        if (i === 39) assert.deepEqual(colors, expected);
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.fail(`Expected ${title}, got ${current}`);
  }
  await waitTitle('Geen Smartschool-tab');
  const school = await browser.newPage();
  await school.setRequestInterception(true);
  let expired = false, failFetch = false;
  const councilCalls = [];
  const writes = [];
  let feedback = '', reportOpen = true;
  school.on('request', request => {
    if (request.isNavigationRequest()) return request.respond({ contentType: 'text/html', body: '<title>Test</title>' });
    const url = new URL(request.url());
    if (url.searchParams.get('file') === 'classcouncil_dash') {
      councilCalls.push(url.searchParams.get('scID'));
      return request.respond({ contentType: 'text/html', body: '<div classID="88" skoreClassID="1"></div>' });
    }
    const method = new URLSearchParams(request.postData()).get('rpc_method');
    if (failFetch && method === 'getSessionUser') return request.abort('failed');
    const args = JSON.parse(new URLSearchParams(request.postData()).get('rpc_params'));
    if (url.search === '?module=LVS&file=backend&function=RPC') {
      councilCalls.push([method, args]);
      const html = `<div id="columns"><div courseID="4" pos="1,2">DW</div><div courseID="9" pos="1,2">ST</div></div>
        <div id="pupilTitles"><div dojoAttachPoint="rowt_7"><div class="jbox-tooltip">Testleerling</div></div></div>
        <div id="pupilresults"><div uid="7" cid="9_1,2" style="color:red">0</div><div uid="7" cid="4_1,2">72,5</div></div>
        <div dojoAttachPoint="rowt_klasgem" row="0"></div><div id="classresults"><div row="0" col="0">72,5</div></div>`;
      const subjects = { 1: { 4: { coursename: 'Latijn' }, 9: { coursename: 'Wiskunde' } } };
      const result = method === 'getReports' ? [['Herfst', '23', '', 'a', 0, 'ST1']] : [html, 0, '', '', '', '', JSON.stringify(subjects)];
      return request.respond({ contentType: 'application/json', body: JSON.stringify({ session: 1, result }) });
    }
    if (method === 'saveEvaluation' || method === 'saveGrade') writes.push({ method, args });
    if (method === 'saveType') {
      writes.push({ method, args });
      feedback = args[3];
    }
    const results = {
      saveEvaluation: { state: 1 }, saveGrade: { savedState: 1 },
      getSessionUser: 42,
      getNavigation: { currentWorkyear: 'test', navigation: [{ raw: '5LA', crum: { path: 'Vijfde jaar»Latijn»5LA' },
        data: [{ coursename: 'Latijn', data: { classID: '1', groupID: '2', modelID: '3', courseID: '4', ownerID: '5' } }] }] },
      init: { left_0: { stream: [{ r: 'pupil_7_1', v: '<span>Testleerling</span>' }] }, periods: [{ id: '6', name: 'ST1' }],
        reports: [{ id: '23', periodID: '6', name: 'Herfst', open: Number(reportOpen) }] },
      getReportsResults: { length: 255, results: { stream: [{ r: 'pupil_7_1', c: '4_info', p: [1, 23], v: feedback }] } },
      saveType: { savedState: 1 },
      getEvaluations: { head: [{ title: 'Dictee', short: 'D', max: 10, evaltype: 1, periodID: '6', refID: '8' }],
        details: { stream: [{ r: 'pupil_7_1', c: 8, v: '<span raw="6.5">6,5</span>' }] } }
    };
    if (writes.length) {
      const { args: created } = writes[0];
      results.getEvaluations.head.push({ title: created[5], short: created[6], date: created[8], max: created[9],
        periodID: '6', courseID: '4', evaltype: 1, refID: '9', public: '0' });
      results.getEvaluations.details.stream.push({ r: 'pupil_7_1', c: 9, v: '<div raw=""></div>', p: [1, 0, 17, 5] });
    }
    return request.respond({ contentType: 'application/json', body: JSON.stringify({ session: expired ? 0 : 1, result: results[method] }) });
  });
  await school.goto('https://ruusbroec.smartschool.be/');
  await waitTitle('niet verbonden');
  const schoolId = await page.evaluate(async () => (await chrome.tabs.query({ url: 'https://ruusbroec.smartschool.be/*' }))[0].id);
  const workspace = await browser.newPage();
  await workspace.goto(appUrl.replace('demo=1', 'source=' + schoolId));
  async function checkRoster() {
    await workspace.waitForFunction(() => document.querySelector('#notice.error') || !document.querySelector('#no-exams').hidden, { timeout: 5000 });
    assert.equal(await workspace.$eval('#connection', el => el.textContent), 'ruusbroec.smartschool.be · verbonden');
    assert.equal(await workspace.$eval('#connect.primary', el => el.textContent), 'Verbonden');
    assert.ok(await workspace.$eval('#connect svg', el => el.getBoundingClientRect().width > 0));
    assert.equal(await workspace.$eval('#students strong', el => el.textContent), 'Testleerling');
    assert.equal(await workspace.$$eval('#exam-select option', els => els.length), 0);
  }
  await checkRoster();
  await workspace.select('#course', 'all');
  await workspace.waitForSelector('#council tbody td', { timeout: 5000 });
  assert.deepEqual(councilCalls, ['1', ['getReports', ['1']], ['getClassDetail', ['rep_23', '88', 1, 'a', 0]]]);
  assert.deepEqual(await workspace.$$eval('#council [scope="colgroup"]', nodes => nodes.map(n => n.textContent)), ['Latijn', 'Wiskunde']);
  assert.deepEqual(await workspace.$$eval('#council tbody td', nodes => nodes.map(n => n.textContent)), ['72,5', '0']);
  assert.equal(await workspace.$eval('#council td.below-half', el => el.textContent), '0');
  assert.equal(await workspace.$eval('#council tfoot td', el => el.textContent), '72,5');
  assert.ok(await workspace.$('.exam-toolbar[hidden]'));
  assert.deepEqual(writes, []);
  await workspace.select('#course', '4');
  await workspace.waitForSelector('.exam-toolbar:not([hidden]) #new-exam:not(:disabled)');
  await checkRoster();
  await workspace.goto(appUrl.replace('demo=1', 'source=99999999'));
  await checkRoster();
  await workspace.goto(appUrl.split('?')[0]);
  await workspace.click('#connect');
  await checkRoster();
  failFetch = true;
  await workspace.click('#connect');
  await workspace.waitForSelector('#notice.error', { timeout: 5000 });
  const failure = await workspace.$eval('#notice.error', el => el.textContent);
  assert.match(failure, /internetverbinding.*leerkrachtaccount.*Skore puntenboek.*Verbinden/);
  assert.doesNotMatch(failure, /Failed to fetch/);
  await workspace.click('#notice.error button');
  failFetch = false;
  expired = true;
  await workspace.click('#connect');
  await workspace.waitForSelector('#notice.error', { timeout: 5000 });
  assert.match(await workspace.$eval('#notice.error', el => el.textContent), /sessie.*leerkrachtaccount.*Skore puntenboek/);
  assert.equal(await workspace.$eval('#connect', el => el.textContent), 'Verbinden');
  assert.equal(await workspace.$eval('#connect svg', el => el.getBoundingClientRect().width), 0);
  expired = false;
  await workspace.click('#connect');
  await workspace.waitForSelector('#connect.primary:not(:disabled)', { timeout: 5000 });
  await checkRoster();
  await workspace.click('#open-import');
  await workspace.click('#load-evaluations');
  await workspace.waitForSelector('#class-overview:not([hidden])', { timeout: 5000 });
  await workspace.waitForSelector('#class-results th[scope="colgroup"]', { timeout: 5000 });
  assert.equal(await workspace.$eval('#class-results th[scope="colgroup"]', el => el.textContent), 'Dictee (D)');
  assert.deepEqual(await workspace.$$eval('#class-results tbody td', cells => cells.map(c => c.innerText)), ['6,5', '6,5']);
  await workspace.click('.student');
  assert.equal(await workspace.$eval('.mistakes.active b', el => el.textContent), '6,5');
  assert.equal(await workspace.$eval('[data-deduction]', el => el.firstChild.textContent.trim()), '−3,5');
  await workspace.click('#edit-exam');
  await workspace.$eval('[data-field="name"]', el => { el.value = 'Nieuw dictee'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await workspace.click('#exam-form button[type="submit"]');
  await workspace.click('#show-class');
  assert.equal(await workspace.$eval('#push', el => el.textContent.trim()), 'Publiceer in Smartschool');
  assert.ok(await workspace.$('#push svg'));
  await workspace.click('#push');
  assert.deepEqual(await workspace.$$eval('#publish-dialog[open] strong', rows => rows.map(el => el.textContent)), ['Evaluaties', 'Vakcommentaar']);
  await workspace.keyboard.press('Escape');
  assert.deepEqual(writes, []);
  await workspace.click('#push');
  await workspace.click('#publish-evaluations');
  await workspace.waitForSelector('#push-dialog[open]', { timeout: 3000 });
  assert.match(await workspace.$eval('#push-list', el => el.textContent), /Nieuw dictee.*1 van 1 scores/);
  await workspace.click('#push-cancel');
  assert.deepEqual(writes, []);
  await workspace.click('#push');
  await workspace.click('#publish-evaluations');
  await workspace.waitForSelector('#push-dialog[open]');
  assert.deepEqual(writes, []);
  await workspace.click('#push-confirm');
  await workspace.waitForFunction(() => document.querySelector('#push-cancel').textContent === 'Sluiten', { timeout: 5000 });
  assert.match(await workspace.$eval('#push-status', el => el.textContent), /^Smartschool bevestigde 1 van 1.*1 van 1/);
  assert.deepEqual(writes.map(w => w.method), ['saveEvaluation', 'saveGrade']);
  assert.deepEqual(writes[0].args.slice(0, 8), [0, '5', 42, '4', 'Latijn', 'Nieuw dictee', 'D', '6']);
  assert.equal(writes[0].args[12], 0);
  assert.deepEqual(writes[1].args, ['9', 'pupil_7_1', '6.5', 42, 0, 0, 0, '0', ['3', '2'], '17', '5']);
  await workspace.click('#push-cancel');
  await workspace.click('#push');
  await workspace.click('#publish-evaluations');
  await workspace.waitForSelector('#push-dialog[open]');
  assert.equal(await workspace.$eval('#push-confirm', el => el.hidden), true);
  assert.match(await workspace.$eval('#push-list', el => el.textContent), /Bestaat al/);
  await workspace.click('#push-cancel');
  await workspace.click('#push');
  await workspace.click('#publish-comments');
  await workspace.type('#comment-name', 'Testtekst');
  await workspace.type('#comment-body', 'Dag {{Voornaam}}, je hebt {{Totaalscore}} punten.');
  await workspace.click('#comment-save');
  assert.equal(await workspace.$('#comment-report'), null);
  assert.equal(await workspace.$eval('#comment-default', el => el.closest('label').firstChild.textContent.trim()), 'Standaard voor dit rapport');
  const review = async () => {
    await workspace.click('#comment-push');
    await workspace.waitForSelector('#feedback-dialog[open] input', { timeout: 5000 });
  };
  await workspace.click('#comment-close');
  await workspace.click('#push');
  await workspace.click('#publish-comments');
  await workspace.waitForSelector('#feedback-dialog[open] input', { timeout: 5000 });
  assert.match(await workspace.$eval('#feedback-context', el => el.textContent), /Herfst/);
  assert.match(await workspace.$eval('#feedback-list', el => el.textContent), /Dag Testleerling, je hebt 6,5 punten/);
  await workspace.click('#feedback-close');
  assert.equal(writes.length, 2);
  await workspace.click('#comments');
  await review();
  feedback = 'Gewijzigd tijdens controle';
  await workspace.click('#feedback-confirm');
  await workspace.waitForFunction(() => document.querySelector('#feedback-status').textContent.includes('gewijzigd'), { timeout: 5000 });
  assert.equal(writes.length, 2);
  await workspace.click('#feedback-close');
  await review();
  assert.equal(await workspace.$eval('#feedback-confirm', el => el.disabled), true);
  await workspace.click('#feedback-list input');
  await workspace.click('#feedback-confirm');
  await workspace.waitForFunction(() => document.querySelector('#feedback-status').textContent.startsWith('Vakcommentaar opgeslagen'), { timeout: 5000 });
  assert.deepEqual(writes.slice(2), [{ method: 'saveType', args: ['info', '4_info', 'pupil_7_1',
    'Dag Testleerling, je hebt 6,5 punten.', ['1', '23'], ['3', '2']] }]);
  await workspace.click('#feedback-close');
  reportOpen = false;
  await workspace.click('#comment-push');
  await workspace.waitForFunction(() => document.querySelector('#feedback-status').textContent.includes('gesloten'), { timeout: 5000 });
  assert.equal(writes.length, 3);
  await workspace.close();
  const rpc = method => page.evaluate(async method => {
    const [tab] = await chrome.tabs.query({ url: 'https://ruusbroec.smartschool.be/*' });
    return chrome.runtime.sendMessage({ type: 'rpc', tabId: tab.id, method, params: method === 'getNavigation' ? [42,0] : [], teacher: 42 });
  }, method);
  assert.equal((await rpc('getSessionUser')).result, 42);
  assert.equal((await rpc('getNavigation')).ok, true);
  await waitTitle('Smartschool verbonden');
  await page.bringToFront();
  await page.reload();
  await waitTitle('Smartschool verbonden');
  expired = true;
  assert.equal((await rpc('init')).ok, false);
  await waitTitle('niet verbonden');
  expired = false;
  await rpc('getNavigation');
  await waitTitle('Smartschool verbonden');
  await school.goto('https://ruusbroec.smartschool.be/login');
  await waitTitle('niet verbonden');
  await school.close();
  await waitTitle('Geen Smartschool-tab');
  const result = await page.evaluate(() => chrome.runtime.sendMessage({ type: 'rpc', tabId: -1, method: 'getSessionUser', params: [] }));
  assert.equal(result.ok, false);
  assert.deepEqual(errors, []);
  console.log('Unpacked extension smoke check passed: MV3 service worker loaded, extension UI rendered, minimal permissions confirmed and background message handler responded.');
} finally { await browser.close(); }
