// Rebuild original artwork and capture the UI with fictional data and no school requests.
import { storeArt } from './store-art.mjs';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const root = path.resolve(import.meta.dirname, '..');
const files = new Set(['app.html', 'app.js', 'styles.css', 'core.js', 'comments.js', 'excel.js', 'pdf.js', 'bridge.js', 'icon.js', 'privacy.html', ...[16,32,48,128].map(s => `icons/icon-${s}.png`)]);
const server = http.createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1);
  if (!files.has(name)) { res.writeHead(404).end(); return; }
  try {
    res.setHeader('Content-Type', ({'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png'})[path.extname(name)]);
    res.end(await fs.readFile(path.join(root, name)));
  } catch { res.writeHead(404).end(); }
});
await fs.mkdir(path.join(root, 'icons'), { recursive: true });
await fs.mkdir(path.join(root, 'store-assets'), { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await puppeteer.launch({ executablePath: process.env.BROWSER_PATH, headless: true });
  const page = await browser.newPage();
  // Capture a desktop layout at 80% device scale: exported PNGs are 1280x800.
  await page.setViewport({ width:1600, height:1000, deviceScaleFactor:0.8 });
  const unexpected = [];
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (new URL(request.url()).origin === origin || /^(data|blob):/.test(request.url())) request.continue();
    else { unexpected.push(request.url()); request.abort(); }
  });
  await page.goto(`${origin}/app.html`);
  for (const size of [16,32,48,128]) {
    const data = await page.evaluate(async size => {
      const { drawIcon } = await import('./icon.js');
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (size === 128) ctx.translate(16,16);
      drawIcon(ctx, 1, size === 128 ? 96 : size);
      return canvas.toDataURL('image/png').split(',')[1];
    }, size);
    await fs.writeFile(path.join(root, `icons/icon-${size}.png`), Buffer.from(data, 'base64'));
  }
  await fs.copyFile(path.join(root,'icons/icon-128.png'), path.join(root,'store-assets/store-icon-128.png'));
  for (const [wide, name] of [[false, 'promo-440x280'], [true, 'marquee-1400x560']]) {
    const data = await page.evaluate(storeArt, wide);
    await fs.writeFile(path.join(root, 'store-assets', name + '.png'), Buffer.from(data, 'base64'));
  }
  await page.goto(`${origin}/app.html?demo=1`);
  await page.waitForSelector('.question.active');
  for (const [index,keys] of ['jllmlkljllmk','nnjljnljkljh','llmmlmlklmlm','jkljkljkljkl','mmmmllmmmmll'].entries()) {
    await page.click(`.student[data-student="demo-${index}"]`);
    await page.keyboard.type(keys);
  }
  const demo = await page.evaluate(() => ({
    db: JSON.parse(localStorage.getItem(Object.keys(localStorage).find(key => key.startsWith('examenteller-v1|demo|')))),
    names: [...document.querySelectorAll('.student strong')].map(el => el.textContent)
  }));
  assert.equal(demo.names.length, 5);
  assert.equal(Object.keys(demo.db.exams[0].scores).length, 5);
  await page.evaluateOnNewDocument(({ db, names }) => {
    if (!location.search.includes('source=')) return;
    const exam = db.exams[0];
    const categories = [['Woordenschat', 'Grammatica'], ['Vertaling', 'Tekstbegrip'], ['Geschiedenis', 'Mythologie']];
    exam.categories = categories.flat();
    exam.sections.forEach((s, i) => s.questions.forEach((q, j) => { q.category = categories[i][Math.floor(j / 2)]; }));
    const pupils = names.map((name, i) => ({ uid: String(i + 1), name }));
    exam.scores = Object.fromEntries(pupils.map(({ uid }, i) => ['pupil_' + uid + '_1', exam.scores['demo-' + i]]));
    const columns = ['Latijn', 'Nederlands'].map((title, i) =>
      ({ title, name: 'DW', course: String(i+1), key: 'dw' + i }));
    const marks = [[78,82],[34,58],[88,92],[65,72],[93,85]];
    const data = {
      getSessionUser: 42,
      getNavigation: { currentWorkyear: 'voorbeeld', navigation: [{ raw: '5LA', crum: { path: 'Vijfde jaar»Latijn-Wetenschappen»5LA' },
        data: [{ coursename: 'Latijn', data: { classID: '1', groupID: '2', modelID: '3', courseID: '4', ownerID: '5' } }] }] },
      init: { left_0: { stream: pupils.map(p => ({ r: 'pupil_' + p.uid + '_1', v: p.name })) },
        reports: [{ id: '6', name: 'ST1', fullname: 'Kerstrapport', open: 1 }] },
      councilReports: { lvsID: '12', reports: [{ id: '6', name: 'Kerstrapport', kind: 'a', flag: 0 }] },
      councilDetail: { columns, summaries: [], pupils: pupils.map((p, i) => ({ ...p, scores: Object.fromEntries(
        columns.map(({key}, j) => [key, { text: String(marks[i][j]), low: marks[i][j] < 50 }])) })) }
    };
    const respond = method => {
      if (!Object.hasOwn(data, method)) throw new Error('Unsupported mock request ' + method);
      return { ok: true, origin: 'https://voorbeeld.smartschool.be', result: structuredClone(data[method]) };
    };
    window.chrome = {
      runtime: { sendMessage: async msg => respond(msg.method) },
      scripting: { executeScript: async ({args}) => [{ result: respond(args[0]) }] },
      storage: { local: { get: async key => ({ [key]: structuredClone(db) }), set: async () => {} } }
    };
  }, demo);
  await page.goto(origin + '/app.html?source=1');
  await page.waitForSelector('.question.active');
  async function capture(name) {
    await page.mouse.move(0,0);
    await page.evaluate(() => {
      document.querySelectorAll('#toasts button').forEach(el => el.click());
      document.activeElement.blur();
      window.scrollTo(0,0);
    });
    await page.screenshot({path:path.join(root,'store-assets', name + '-1280x800.png')});
  }
  await capture('01-scoring');
  await page.click('#show-class');
  await page.waitForSelector('#class-overview:not([hidden])');
  await page.waitForSelector('#push:not([hidden])');
  await capture('02-class-overview');
  await page.click('#comments');
  await page.click('#comment-new');
  await page.type('#comment-name','Algemene feedback');
  await page.type('#comment-body', [
    'Dag {{Voornaam}}, je behaalde {{Totaalscore}}/{{Totaalmaximum}} voor Latijn.',
    ...['Taal', 'Lectuur', 'Cultuur'].map((name, i) =>
      `${name}: {{Score · ${i+1}. ${name}}}/{{Maximum · ${i+1}. ${name}}}`),
    'Blijf de woordenschat regelmatig herhalen.'
  ].join('\n'));
  await page.click('#comment-save');
  await page.waitForFunction(() => document.querySelector('#comment-output').textContent.includes('22/36'));
  await page.evaluate(() => { document.querySelector('#comment-body').scrollTop=0; document.querySelector('#comment-dialog').scrollTop=0; });
  await capture('03-comments');
  await page.click('#comment-close');
  await page.click('#view-chart');
  await page.click('#chart-percent');
  await page.waitForSelector('#chart-bars .chart-track');
  await capture('04-graph');
  await page.select('#course','all');
  await page.waitForSelector('#council tbody td');
  await page.click('#council-view-boxplot');
  await page.waitForSelector('.council-chart .plot-track');
  await capture('05-subjects');
  const privacy = await page.goto(`${origin}/privacy.html`);
  assert.equal(privacy.status(),200);
  assert.equal(await page.$eval('html',el=>el.lang),'nl');
  assert.deepEqual(unexpected,[], 'Asset capture must not contact external services');
  console.log('Generated icons, both promotions and 5 fictional screenshots. Privacy page loaded. No external requests.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
