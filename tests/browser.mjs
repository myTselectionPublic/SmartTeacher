// Uses any installed Puppeteer plus Chrome/Edge. No Smartschool network requests.
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const root = path.resolve(import.meta.dirname, '..');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const server = http.createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname;
    if (!/^\/(?:[a-z-]+\.(js|css|html)|icons\/icon-(16|32|48|128)\.png)$/.test(name)) { res.writeHead(404).end(); return; }
  try { const file = path.join(root, name); res.setHeader('Content-Type', types[path.extname(file)]); res.end(await fs.readFile(file)); }
  catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await puppeteer.launch({ executablePath: process.env.BROWSER_PATH, headless: true, args: ['--no-first-run', '--disable-gpu'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 1100 });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const base = `http://127.0.0.1:${server.address().port}/app.html`;
  await page.goto(`${base}?demo=1`); await page.waitForSelector('.question.active');
  assert.equal(await page.$$eval('.student', els => els.length), 5);
  const red = 'rgb(188, 37, 55)';
  const markedRows = () => page.$$eval('.question', rows => rows.filter(row => {
    const marker = getComputedStyle(row, '::before');
    return marker.content !== 'none' && parseFloat(marker.borderLeftWidth) > 0 &&
      parseFloat(marker.left) + parseFloat(marker.borderLeftWidth) < parseFloat(getComputedStyle(row).paddingLeft);
  }).map(row => row.dataset.question));
  assert.deepEqual(await markedRows(), ['0']);
  await page.focus('#search');
  await page.keyboard.press('ArrowDown');
  assert.deepEqual(await markedRows(), []);
  await page.$eval('#search', el => el.blur());
  assert.deepEqual(await markedRows(), ['0']);
  await page.keyboard.press('ArrowUp');
  assert.deepEqual(await markedRows(), ['0']);
  await page.click('[data-question="3"]');
  await page.keyboard.press('ArrowDown');
  assert.deepEqual(await markedRows(), ['4']);
  assert.equal(await page.$eval('.question.active .question-num', el => el.textContent), '01');
  await page.keyboard.press('ArrowUp');
  assert.deepEqual(await markedRows(), ['3']);
  await page.click('[data-question="0"]');
  const sectionColor = () => page.$eval('.section-head span:last-child', el => getComputedStyle(el).color);
  assert.notEqual(await sectionColor(), red);
  await page.keyboard.type('lll');
  assert.notEqual(await sectionColor(), red);
  assert.equal(await page.$('.summary .below-half'), null);
  await page.click('#undo');
  assert.equal(await sectionColor(), red);
  assert.equal(await page.$$eval('.summary .below-half', els => els.length), 2);
  await page.click('#undo');
  await page.click('#undo');
  for (const width of [1440, 1024, 800]) {
    await page.setViewport({ width, height: 650 });
    await page.click('[data-question="9"]');
    assert.deepEqual(await markedRows(), ['9']);
    await page.keyboard.press('j');
    assert.deepEqual(await markedRows(), ['10']);
    assert.ok(await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const panel = rect('.summary'), question = rect('.question.active'), footer = rect('footer');
      return panel.top >= 0 && panel.bottom <= footer.top && question.bottom <= footer.top &&
        (question.right <= panel.left || question.top >= panel.bottom);
    }), `Overzicht and active question visible at ${width}px`);
    assert.ok(await page.evaluate(() => {
      const panel = document.querySelector('.summary');
      const label = panel.querySelector('.summary-row span');
      const score = panel.querySelector('.summary-row strong');
      label.textContent = 'Woordenschat en thematische werkwoorden';
      score.textContent = '32,5 / 40';
      const range = document.createRange();
      range.selectNodeContents(score);
      if (range.getClientRects().length !== 1) return false;
      range.selectNodeContents(label);
      if (innerWidth >= 1440 && range.getClientRects().length !== 1) return false;
      label.textContent = 'W'.repeat(100);
      return panel.scrollWidth <= panel.clientWidth && label.getBoundingClientRect().right < score.getBoundingClientRect().left;
    }), `Overzicht keeps scores together and wraps only long labels at ${width}px`);
    await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control');
  }
  await page.setViewport({ width: 1440, height: 1100 });
  await page.evaluate(() => {
    window.alertStarts = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      start.apply(this, args);
      window.alertStarts++;
    };
  });
  const alerts = () => page.evaluate(() => window.alertStarts);
  await page.click('#questions .question');
  for (const key of ['h', 'j', 'k', 'l', 'm']) await page.keyboard.press(key);
  await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ù', bubbles: true })));
  await page.keyboard.press('n');
  assert.match(await page.$eval('#total', el => el.textContent), /10,5 \/ 36/);
  assert.equal(await page.$eval('.question.active', el => el.dataset.question), '7');
  await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control');
  assert.equal(await page.$eval('.question.active', el => el.dataset.question), '6');
  assert.match(await page.$eval('#progress-label', el => el.textContent), /^6 van 12/);
  await page.keyboard.press('n');
  await page.click('#search'); await page.type('#search', 'h');
  assert.match(await page.$eval('#progress-label', el => el.textContent), /^7 van 12/);
  await page.keyboard.press('x');
  await page.$eval('#search', el => { el.value = ''; el.dispatchEvent(new Event('input')); });
  assert.equal(await page.$eval('.student.active', el => el.dataset.student), 'demo-0');
  await page.click('[data-student="demo-0"]');
  await page.keyboard.press('x');
  assert.equal(await page.$eval('.student.active', el => el.dataset.student), 'demo-1');
  assert.match(await page.$eval('#total', el => el.textContent), /^0 \/ 36/);
  await page.keyboard.press('j');
  await page.click('[data-student="demo-0"]');
  await page.keyboard.press('x');
  assert.equal(await page.$eval('.question.active', el => el.dataset.question), '1');
  await page.click('[data-student="demo-4"]');
  assert.equal(await alerts(), 0);
  await page.keyboard.press('x');
  assert.equal(await alerts(), 1);
  await page.click('#next');
  assert.equal(await alerts(), 2);
  assert.match(await page.$eval('#notice.warning', el => el.textContent), /laatste leerling/);
  await page.click('[data-question="11"]');
  await page.keyboard.press('n');
  assert.equal(await alerts(), 3);
  await page.keyboard.type('1,5');
  assert.equal(await alerts(), 3);
  await page.keyboard.press('Enter');
  assert.equal(await alerts(), 4);
  assert.match(await page.$eval('#notice', el => el.textContent), /Laatste vraag ingevuld/);
  await page.keyboard.press('Backspace');
  await page.click('[data-question="0"]');
  assert.equal(await page.$eval('.student.active', el => el.dataset.student), 'demo-4');
  assert.equal(await page.$('.summary input'), null);
  await page.evaluate(() => document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: '1', shiftKey: true, bubbles: true })));
  await page.keyboard.type(',25');
  assert.equal(await page.$eval('.pending-score', el => el.textContent), '1,25');
  assert.match(await page.$eval('#total', el => el.textContent), /^0 \/ 36/);
  await page.keyboard.press('Enter');
  assert.equal(await page.$eval('.question.active', el => el.dataset.question), '1');
  assert.match(await page.$eval('#total', el => el.textContent), /^1,25 \/ 36/);
  await page.keyboard.type('12');
  await page.keyboard.press('Enter');
  assert.equal(await page.$eval('.question.active', el => el.dataset.question), '1');
  assert.match(await page.$eval('#notice.error', el => el.textContent), /tussen 0 en 3/);
  await page.keyboard.press('Backspace');
  await page.keyboard.type('.5');
  await page.keyboard.press('Enter');
  assert.match(await page.$eval('#total', el => el.textContent), /^2,75 \/ 36/);
  await page.keyboard.type('2');
  await page.keyboard.press('Escape');
  assert.equal(await page.$('.pending-score'), null);
  await page.click('#undo');
  await page.click('#undo');
  await page.keyboard.press('j');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Backspace');
  assert.equal(await page.$eval('.question.active', el => el.dataset.question), '0');
  assert.match(await page.$eval('#progress-label', el => el.textContent), /^0 van 12/);
  await page.click('[data-student="demo-0"]');
  await page.reload(); await page.waitForSelector('.question.active');
  assert.match(await page.$eval('#total', el => el.textContent), /10,5 \/ 36/);
  await page.click('#edit-exam'); await page.waitForSelector('#editor[open]');
  await page.click('.edit-section summary');
  assert.equal(await page.$eval('.edit-section', el => el.open), false);
  assert.match(await page.$eval('.edit-section summary', el => el.textContent), /Taal.*4 vragen.*12 punten/);
  assert.equal(await page.$('[data-field="label"]'), null);
  assert.deepEqual(await page.$$eval('.edit-section', sections => sections.map(section => [...section.querySelectorAll('.sequence')].map(el => el.textContent))), Array.from({ length: 3 }, () => ['1', '2', '3', '4']));
  assert.deepEqual(await page.$$eval('#questions .section', sections => sections.map(section => [...section.querySelectorAll('.question-num')].map(el => el.textContent))), Array.from({ length: 3 }, () => ['01', '02', '03', '04']));
  await page.type('#category-name', 'Vertaling');
  await page.click('#add-category');
  assert.deepEqual(await page.$$eval('.edit-section', els => els.map(el => el.open)), [false, true, true]);
  await page.click('.edit-section summary');
  assert.equal(await page.$eval('.edit-section', el => el.open), true);
  await page.select('.edit-question select', 'Vertaling');
  await page.click('#categories [data-action="rename"][data-index="3"]');
  await page.keyboard.press('End');
  await page.keyboard.type(' A');
  await page.click('#add-category');
  assert.equal(await page.$eval('.edit-question select', el => el.value), 'Vertaling A');
  await page.click('#exam-form button[type="submit"]');
  await page.reload(); await page.waitForSelector('.question.active');
  assert.match(await page.$eval('#category-totals', el => el.textContent), /Vertaling A0,5 \/ 3/);
  await page.click('#edit-exam');
  await page.$eval('[data-q="0"][data-field="max"]', el => { el.value = '0.25'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('#exam-form button[type="submit"]');
  assert.match(await page.$eval('#editor-error', el => el.textContent), /bestaande score/);
  await page.click('#cancel-editor');
  await page.click('[data-question="0"]'); await page.keyboard.press('j');
  assert.match(await page.$eval('#total', el => el.textContent), /11 \/ 36/);
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#edit-exam');
  await page.$eval('[data-q="0"][data-field="max"]', el => { el.value = '1.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('#exam-form button[type="submit"]');
  await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ù', bubbles: true })));
  assert.match(await page.$eval('#notice', el => el.textContent), /tussen 0 en 1,5/);
  assert.equal(await page.$eval('#toasts', el => getComputedStyle(el).position), 'fixed');
  for (const width of [480, 1440]) {
    await page.setViewport({ width, height: 1100 });
    assert.ok(await page.$eval('#notice', el => {
      const rect = el.getBoundingClientRect();
      return rect.top === 16 && rect.right === innerWidth - 16 && rect.left >= 0;
    }));
  }
  await new Promise(resolve => setTimeout(resolve, 3300));
  await page.click('#notice.error button');
  assert.equal(await page.$('#notice'), null);
  await page.keyboard.press('k');
  await page.waitForSelector('#notice [role=status]');
  await page.waitForSelector('#notice', { hidden: true, timeout: 5000 });
  await page.click('#undo');
  assert.equal(await page.$eval('.question.active', el => el.dataset.question), '0');
  await page.evaluate(() => {
    const original = URL.createObjectURL;
    URL.createObjectURL = blob => { window.testDownload = blob; return original(blob); };
    HTMLAnchorElement.prototype.click = () => {};
  });
  await page.click('#export');
  assert.match(await page.$eval('#export-scope', el => el.textContent), /Alle klassen/);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => window.testDownload), undefined);
  const exportFile = async selector => {
    await page.click('#export');
    await page.click(selector);
    assert.equal(await page.$eval('#export-dialog', el => el.open), false);
  };
  await exportFile('#csv');
  const csv = await page.evaluate(() => window.testDownload.text());
  assert.ok(csv.includes('"11"')); assert.ok(csv.includes('"Onvolledig"'));
  await exportFile('#backup-setup');
  const setup = await page.evaluate(() => window.testDownload.text());
  assert.ok(!setup.includes('demo-') && !setup.includes('contextKey'));
  await exportFile('#backup');
  const backup = await page.evaluate(() => window.testDownload.text());
  assert.ok(Object.keys(JSON.parse(backup).exam.scores).length > 0);
  assert.deepEqual(JSON.parse(setup).exam, { ...JSON.parse(backup).exam, scores: {} });
  assert.ok(!backup.includes('"label"'));
  assert.ok(JSON.parse(backup).exam.categories.includes('Vertaling A'));
  assert.equal(JSON.parse(backup).exam.name, 'Examen Latijn · december');
  assert.equal(await page.$eval('#new-exam', el => el.textContent), '+ Nieuwe evaluaties');
  assert.ok(await page.$('#exam-select + #edit-exam + #new-exam'));
  assert.equal(await page.$eval('#delete-exam', el => el.textContent), 'Evaluatie verwijderen');
  assert.equal(await page.$eval('#exam-select', el => el.getAttribute('aria-label')), 'Examen');
  await page.click('#open-import');
  assert.equal(await page.$eval('#load-evaluations', el => el.hidden), true);
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('#import-file')]);
  await chooser.cancel();
  assert.equal(await page.$eval('#import-dialog', el => el.open), true);
  await page.evaluate(content => {
    const transfer = new DataTransfer(); transfer.items.add(new File([content], 'backup.json', { type: 'application/json' }));
    const input = document.querySelector('#import'); input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true }));
  }, backup);
  await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('inclusief scores'));
  assert.equal(await page.$eval('#import-dialog', el => el.open), false);
  assert.equal(await page.$$eval('#exam-select option', els => els.length), 2);
  assert.match(await page.$eval('#total', el => el.textContent), /11/);
  await page.evaluate(content => {
    const data = JSON.parse(content); data.contextKey = 'different-context';
    const transfer = new DataTransfer(); transfer.items.add(new File([JSON.stringify(data)], 'template.json', { type: 'application/json' }));
    const input = document.querySelector('#import'); input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true }));
  }, backup);
  await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('niet overgenomen'));
  await page.waitForSelector('#notice.warning [role=alert]');
  assert.match(await page.$eval('#total', el => el.textContent), /^0 \/ 34,5/);
  await page.evaluate(content => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([content], 'examenopbouw.json', { type: 'application/json' }));
    const input = document.querySelector('#import'); input.files = transfer.files; input.dispatchEvent(new Event('change'));
  }, setup);
  await page.waitForFunction(() => document.querySelector('#notice')?.textContent.includes('zonder scores'));
  assert.match(await page.$eval('#progress-label', el => el.textContent), /^0 van 12/);
  assert.match(await page.$eval('#total', el => el.textContent), /^0 \/ 34,5/);
  await page.select('#exam-select', JSON.parse(backup).exam.id);
  assert.match(await page.$eval('#total', el => el.textContent), /^11 \/ 34,5/);
  await page.setViewport({ width: 1024, height: 900 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.setViewport({ width: 1440, height: 1100 });
  if (process.env.SCREENSHOT_PATH) await page.screenshot({ path: process.env.SCREENSHOT_PATH, fullPage: true });

  // Two deduction sections followed by a regular question.
  await page.click('#new-exam');
  assert.equal(await page.$('.edit-section, #categories button'), null);
  for (const index of [0, 1]) {
    await page.click('#add-section');
    await page.type(`[data-section="${index}"][data-field="name"]`, 'Dictee ' + (index + 1));
    await page.select(`[data-section="${index}"][data-field="mode"]`, 'mistakes');
    assert.equal(await page.$(`[data-quick="${index}"]`), null);
    await page.type(`[data-section="${index}"][data-field="maxScore"]`, '12');
  }
  await page.click('#add-section');
  await page.type('[data-section="2"][data-field="name"]', 'Slot');
  await page.click('[data-add-q="2"]');
  await page.click('#exam-form button[type="submit"]');
  await page.click('[data-student="demo-0"]');
  await page.keyboard.type('1,25');
  assert.match(await page.$eval('.mistakes .pending-score', el => el.textContent), /−1,25/);
  assert.equal(await page.$('[data-deduction]'), null);
  await page.keyboard.press('NumpadEnter');
  await page.keyboard.type('4.5');
  await page.keyboard.press('Enter');
  await page.keyboard.type('12');
  await page.keyboard.press('Escape');
  await page.keyboard.press('h');
  assert.deepEqual(await markedRows(), ['0']);
  const deductionLabel = () => page.$eval('.mistakes.active .question-label', el => el.firstChild.textContent.trim());
  assert.equal(await deductionLabel(), 'Fouten tellen: -6,25 punten');
  assert.equal(await page.$eval('.mistakes.active b', el => el.textContent), '5,75');
  assert.deepEqual(await page.$$eval('[data-deduction]', els => els.map(el => el.firstChild.textContent.trim())), ['−1,25', '−4,5', '−0,5']);
  await page.keyboard.press('Backspace');
  assert.equal(await deductionLabel(), 'Fouten tellen: 0 punten');
  await page.keyboard.type('hjklm');
  assert.deepEqual(await markedRows(), ['0']);
  for (const [key, index] of [['ArrowDown', '1'], ['ArrowDown', '2'], ['ArrowDown', '2'], ['ArrowUp', '1'], ['ArrowUp', '0']]) {
    await page.keyboard.press(key);
    assert.deepEqual(await markedRows(), [index]);
  }
  assert.match(await page.$eval('#progress-label', el => el.textContent), /^0 van 3/);
  await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ù', bubbles: true })));
  const activeScore = () => page.$eval('.question.active b', el => el.textContent);
  assert.equal(await activeScore(), '1,5');
  assert.equal(await sectionColor(), red);
  assert.equal(await page.$eval('.mistakes.active b', el => getComputedStyle(el).color), red);
  await page.click('#undo');
  assert.equal(await activeScore(), '4,5');
  await page.keyboard.press('j');
  const amounts = () => page.$$eval('[data-deduction]', buttons => buttons.map(b => b.firstChild.textContent.trim()));
  assert.deepEqual(await amounts(), ['−0,5', '−1', '−1,5', '−2', '−2,5', '−1']);
  await page.click('[data-deduction="1"] span');
  assert.deepEqual(await amounts(), ['−0,5', '−1,5', '−2', '−2,5', '−1']);
  assert.equal(await activeScore(), '4,5');
  await page.click('#undo');
  assert.equal(await activeScore(), '3,5');
  await page.click('#show-class');
  assert.equal(await page.$eval('#class-results tbody td', el => el.textContent), '3,5*');
  const overviewWidth = () => page.$eval('#class-overview .class-scroll', el => el.clientWidth);
  const expandedWidth = await overviewWidth();
  await page.click('#class-overview .sidebar-toggle');
  assert.ok(await overviewWidth() > expandedWidth);
  assert.ok(await page.$('#student-sidebar[hidden]'));
  await page.click('#class-overview .sidebar-toggle[aria-expanded="false"]');
  assert.equal(await overviewWidth(), expandedWidth);
  await page.click('[data-student="demo-0"]');
  await page.keyboard.press('Tab');
  assert.equal(await activeScore(), '12');
  assert.deepEqual(await markedRows(), ['1']);
  await page.keyboard.press('Space');
  assert.deepEqual(await markedRows(), ['2']);
  assert.equal(await activeScore(), '—');
  await page.keyboard.press('l');
  assert.equal(await page.$eval('#total', el => el.textContent), '17,5 / 27');
  await exportFile('#backup-setup');
  const mixedSetup = await page.evaluate(async () => JSON.parse(await window.testDownload.text()).exam);
  assert.equal(mixedSetup.sections[0].mode, 'mistakes');
  assert.deepEqual(mixedSetup.scores, {});
  await page.reload();
  await page.waitForSelector('.mistakes.active');
  assert.equal(await activeScore(), '3,5');
  assert.deepEqual(await amounts(), ['−0,5', '−1', '−1,5', '−2', '−2,5', '−1']);
  await page.click('[data-question="2"]');
  await page.click('[data-deduction="2"]');
  assert.equal(await activeScore(), '2');
  assert.equal(await page.$eval('#total', el => el.textContent), '19 / 27');
  assert.equal(await page.$eval('#total-status', el => el.textContent), 'Volledig nagekeken');
  await page.reload();
  await page.waitForSelector('.mistakes.active');
  assert.equal(await activeScore(), '5');
  assert.deepEqual(await amounts(), ['−0,5', '−1', '−2', '−2,5', '−1']);
  assert.equal(await sectionColor(), red);
  await page.click('[data-deduction="1"]');
  assert.equal(await activeScore(), '6');
  assert.notEqual(await sectionColor(), red);
  assert.notEqual(await page.$eval('.mistakes.active b', el => getComputedStyle(el).color), red);

  // Dates and independent section/category scaling survive save, rename and reload.
  const scaledContext = await browser.createBrowserContext();
  const scaled = await scaledContext.newPage();
  scaled.on('pageerror', e => errors.push(e.message));
  await scaled.goto(`${base}?demo=1`); await scaled.waitForSelector('.question.active');
  await scaled.click('#edit-exam');
  for (const [selector, value] of [
    ['[data-section="0"][data-field="date"]', '2026-12-17'],
    ['[data-section="1"][data-field="date"]', '2026-12-18'],
    ['[data-section="0"][data-field="maxScore"]', '10'],
    ['[data-section="1"][data-field="maxScore"]', '20'],
    ['[data-section="0"][data-category="Taal"]', '5']
  ]) await scaled.$eval(selector, (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await scaled.click('#categories [data-action="rename"][data-index="0"]');
  await scaled.$eval('#category-name', el => { el.value = 'Taal hernoemd'; });
  await scaled.click('#add-category');
  assert.equal(await scaled.$eval('[data-section="0"][data-category="Taal hernoemd"]', el => el.value), '5');
  await scaled.click('#exam-form button[type="submit"]');
  await scaled.keyboard.press('j');
  assert.match(await scaled.$eval('#total', el => el.textContent), /^1 \/ 42$/);
  assert.match(await scaled.$eval('#category-totals', el => el.textContent), /Taal hernoemd0,5 \/ 5/);
  assert.equal(await scaled.$eval('.section-date', el => el.textContent), '17/12/2026');
  await scaled.reload(); await scaled.waitForSelector('.question.active');
  assert.match(await scaled.$eval('#total', el => el.textContent), /^1 \/ 42$/);
  await scaled.click('#edit-exam');
  assert.equal(await scaled.$eval('[data-section="1"][data-field="date"]', el => el.value), '2026-12-18');
  assert.equal(await scaled.$eval('[data-section="0"][data-field="maxScore"]', el => el.value), '10');
  for (const width of [480, 1024]) {
    await scaled.setViewport({ width, height: 650 });
    assert.ok(await scaled.$eval('.edit-section-top', row => {
      const abbreviation = row.querySelector('[data-field="abbreviation"]').getBoundingClientRect();
      const date = row.querySelector('[data-field="date"]').getBoundingClientRect();
      const sameHeight = [...row.querySelectorAll('input, button')].every(el => el.getBoundingClientRect().height === date.height);
      return sameHeight && Math.abs(abbreviation.bottom - date.bottom) < 1 && abbreviation.right < date.left &&
        date.right <= row.getBoundingClientRect().right + 1;
    }), `Date beside abbreviation and as tall as the other section controls at ${width}px`);
  }
  const categoryTop = () => scaled.$eval('#categories', el => el.getBoundingClientRect().top);
  const initialTop = await categoryTop();
  await scaled.click('#add-section');
  const visibleHints = () => scaled.$$eval('#categories kbd, .quick-hint', els =>
    els.filter(el => el.getClientRects().length).map(el => el.id || el.textContent));
  const toggle = '[data-section="3"][data-field="useCategories"]';
  assert.equal(await scaled.$eval(toggle, el => el.checked), false);
  await scaled.click('[data-quick="3"]');
  await scaled.keyboard.press('j');
  assert.deepEqual(await visibleHints(), ['hint-3']);
  await scaled.keyboard.press('Escape');
  assert.equal(await scaled.$('.edit-section:last-child .edit-question select'), null);
  await scaled.click('[data-section="3"][data-remove-q="0"]');
  await scaled.click(toggle);
  assert.deepEqual(await visibleHints(), []);
  await scaled.hover('[data-quick="3"]');
  assert.equal(await scaled.$eval('#quick-tip-3', el => el.offsetHeight > 0), true);
  await scaled.click('[data-quick="3"]');
  assert.equal(await scaled.$eval('#quick-tip-3', el => el.offsetHeight), 0);
  assert.deepEqual(await visibleHints(), ['A', 'Z', 'E', 'hint-3']);
  await scaled.keyboard.type('nhajz');
  await scaled.keyboard.type('kelamz');
  await scaled.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ù', bubbles: true })));
  await scaled.keyboard.press('e');
  assert.equal(await categoryTop(), initialTop);
  assert.deepEqual(await scaled.$$eval('.edit-section:last-child .edit-question', rows =>
    rows.map(row => [row.querySelector('input').valueAsNumber, row.querySelector('select').value])),
    [[0.5, 'Taal hernoemd'], [1, 'Cultuur'], [1.5, 'Lectuur'], [2, 'Taal hernoemd'], [2.5, 'Cultuur'], [3, 'Lectuur']]);
  await scaled.keyboard.press('Escape');
  assert.deepEqual(await visibleHints(), []);
  await scaled.click('[data-quick="3"]');
  await scaled.focus('#edit-name');
  assert.deepEqual(await visibleHints(), []);
  await scaled.$eval('#edit-name', el => el.blur());
  assert.equal(await scaled.$eval('#editor', el => el.open), true);
  await scaled.keyboard.type('ha');
  assert.equal(await scaled.$$eval('.edit-section:last-child .edit-question', rows => rows.length), 6);
  await scaled.click('#cancel-editor');
  await scaled.click('#edit-exam');
  await scaled.type('.dialog-heading h2 #edit-name', ' tijdelijk');
  await scaled.click('#cancel-editor');
  await scaled.click('#edit-exam');
  assert.equal(await scaled.$eval('#edit-name', el => el.value), 'Examen Latijn · december');
  await scaled.select('select[data-section="1"][data-q="3"]', 'Taal hernoemd');
  await scaled.click('#exam-form button[type="submit"]');
  await scaled.type('#search', 'Emma');
  await scaled.click('aside a#show-class');
  assert.ok(await scaled.$('main section#class-overview:not([hidden])'));
  assert.equal(await scaled.$('.student.active'), null);
  const results = () => scaled.$$eval('#class-results tbody tr:has(td), #class-results tfoot tr',
    rows => rows.map(row => [...row.cells].slice(1).map(cell => cell.textContent)));
  const partial = await results();
  assert.equal(partial.length, 8);
  assert.deepEqual(await scaled.$$eval('#class-results th[scope="colgroup"]', cells =>
    cells.map(th => [th.textContent, th.colSpan])), [['Taal', 2], ['Lectuur', 3], ['Cultuur', 2]]);
  assert.deepEqual(await scaled.$$eval('#class-results thead tr:last-child th', cells =>
    cells.map(th => th.textContent)), ['Taal hernoemd/ 5', 'Subtotaal/ 10', 'Lectuur/ 9', 'Taal hernoemd/ 3', 'Subtotaal/ 20', 'Cultuur/ 12', 'Subtotaal/ 12']);
  assert.deepEqual(partial[0], ['0,5*', '1*', '—', '—', '—', '—', '—', '1*']);
  assert.deepEqual(await scaled.$$eval('#class-results td.below-half', cells => cells.map(c => c.textContent)), ['0,5*', '1*', '1*']);
  assert.equal(await scaled.$eval('#class-results tbody td:last-child', el => getComputedStyle(el).color), 'rgb(188, 37, 55)');
  assert.deepEqual(partial[5], Array(8).fill('—'));
  await scaled.click('#view-chart');
  assert.ok(await scaled.$('#class-chart:not([hidden])'));
  assert.ok(await scaled.$('.class-scroll[hidden]'));
  assert.equal(await scaled.$eval('#chart-bars .below-half strong', el => el.textContent), '1* / 42');
  assert.equal(await scaled.$eval('#chart-stats strong', el => el.textContent), '—');
  await scaled.click('#view-boxplot');
  assert.equal(await scaled.$$eval('.boxplot', els => els.length), 4);
  assert.equal(await scaled.$('.plot-track'), null);
  await scaled.click('#view-chart');
  await scaled.click('#chart-percent');
  assert.equal(await scaled.$eval('#chart-bars .below-half strong', el => el.textContent), '2,4%*');
  assert.equal(await scaled.$eval('#chart-stats strong', el => el.textContent), '—');
  for (const width of [1440, 760, 480]) {
    await scaled.setViewport({ width, height: 700 });
    assert.ok(await scaled.$eval('#class-chart', chart => {
      const bar = chart.querySelector('.chart-track');
      return chart.scrollWidth <= chart.clientWidth && bar.clientWidth > 0 &&
        Math.abs(bar.firstElementChild.getBoundingClientRect().width - bar.clientWidth / 42) < 1;
    }), `Chart fits and shows the right score proportion at ${width}px`);
  }
  await scaled.setViewport({ width: 1024, height: 650 });
  await scaled.select('#chart-metric', 'all');
  const firstPupilBars = () => scaled.$$eval('.chart-pupil:first-of-type .chart-row', bars =>
    bars.map(bar => [bar.firstElementChild.textContent, bar.lastElementChild.textContent]));
  assert.equal(await scaled.$$eval('.chart-pupil', pupils => pupils.length), 5);
  assert.deepEqual(await firstPupilBars(), [['Taal', '10%*'], ['Lectuur', '—'], ['Cultuur', '—'], ['Totaal', '2,4%*']]);
  await scaled.select('#chart-metric', await scaled.$eval('#chart-metric option:nth-child(4)', el => el.value));
  assert.equal(await scaled.$eval('#chart-bars .below-half strong', el => el.textContent), '10%*');
  await scaled.click('#chart-points');
  assert.equal(await scaled.$eval('#chart-bars .below-half strong', el => el.textContent), '0,5* / 5');
  await scaled.click('#show-categories');
  assert.equal(await scaled.$eval('#chart-metric', el => el.value), 'total');
  assert.equal(await scaled.$$eval('#chart-metric option', els => els.length), 5);
  await scaled.select('#chart-metric', 'all');
  assert.deepEqual(await firstPupilBars(), [['Taal', '1* / 10'], ['Lectuur', '—'], ['Cultuur', '—'], ['Totaal', '1* / 42']]);
  await scaled.select('#chart-metric', 'total');
  await scaled.click('#show-categories');
  await scaled.click('#view-table');
  assert.deepEqual(await results(), partial);
  await scaled.keyboard.press('m');
  await scaled.click('[data-student="demo-0"]');
  assert.ok(await scaled.$('#class-overview[hidden]'));
  assert.equal(await scaled.$eval('#total', el => el.textContent), '1 / 42');
  assert.equal(await scaled.$eval('#total', el => getComputedStyle(el).color), 'rgb(188, 37, 55)');
  await scaled.click('[data-question="1"]');
  for (let i = 1; i < 12; i++) await scaled.keyboard.press('n');
  await scaled.keyboard.press('x');
  for (let i = 0; i < 4; i++) await scaled.keyboard.press('n');
  await scaled.click('#show-class');
  const graded = await results();
  assert.deepEqual(graded[0], ['0,5', '1', '0', '0', '0', '0', '0', '1']);
  assert.deepEqual(graded[5], ['0,3', '0,5', '0', '0', '0', '0', '0', '1']);
  assert.deepEqual(graded[6], ['0,25', '0,5', '0', '0', '0', '0', '0', '1']);
  assert.deepEqual(graded[7], ['2 / 5', '2 / 5', ...Array(6).fill('1 / 5')]);
  await scaled.click('#comments');
  await scaled.type('#comment-name', 'Resultaat');
  assert.equal(await scaled.$eval('#comment-copy-all', el => el.disabled), true);
  await scaled.click('#comment-insert-all');
  assert.equal(await scaled.$eval('#comment-output', el => el.textContent),
    'Dag Emma,\n\nTaal: 1/10\n\nLectuur: 0/20\n  • Lectuur: 0/9\n  • Taal hernoemd: 0/3\n\nCultuur: 0/12\n\nTotaal: 1/42');
  await scaled.select('#comment-student', 'demo-1');
  assert.match(await scaled.$eval('#comment-output', el => el.textContent), /^Dag Lucas,\n\nTaal: 0\/10/);
  await scaled.select('#comment-student', 'demo-0');
  await scaled.$eval('#comment-body', el => el.select());
  const insertField = async index => {
    const token = await scaled.$eval('#comment-field', (el, i) => el.options[i].value, index);
    await scaled.select('#comment-field', token);
    await scaled.click('#comment-insert');
  };
  await insertField(0);
  for (const index of [1, 2, 3, 4]) {
    await scaled.keyboard.type(' ');
    await insertField(index);
  }
  assert.equal(await scaled.$eval('#comment-output', el => el.textContent), 'Emma 1 10 0,5 5');
  await scaled.evaluate(() => {
    navigator.clipboard.writeText = async text => { window.copiedComment = text; };
  });
  await scaled.focus('#comment-name');
  await scaled.hover('#comment-name');
  assert.equal(await scaled.$eval('#comment-copy-all', el => getComputedStyle(el).opacity), '0');
  await scaled.hover('#comment-body');
  assert.equal(await scaled.$eval('#comment-copy-all', el => getComputedStyle(el).opacity), '1');
  await scaled.click('#comment-copy-all');
  assert.equal(await scaled.evaluate(() => window.copiedComment), await scaled.$eval('#comment-body', el => el.value));
  await scaled.hover('#comment-output');
  await scaled.click('#comment-copy');
  assert.equal(await scaled.evaluate(() => window.copiedComment), 'Emma 1 10 0,5 5');
  await scaled.click('#comment-save');
  await scaled.select('#comment-student', 'demo-2');
  assert.equal(await scaled.$eval('#comment-copy', el => el.disabled), true);
  await scaled.click('#comment-new');
  await scaled.type('#comment-name', 'Alternatief');
  await scaled.type('#comment-body', 'Dag ');
  await insertField(0);
  await scaled.click('#comment-save');
  assert.equal(await scaled.$('#comment-choice'), null);
  const resultTemplate = await scaled.$eval('#comment-default', el => el.value);
  await scaled.select('#comment-default', await scaled.$eval('#comment-list', el => el.value));
  await scaled.click('#comment-close');
  await scaled.reload(); await scaled.waitForSelector('.question.active');
  await scaled.click('#show-class');
  await scaled.click('#comments');
  assert.equal(await scaled.$eval('#comment-output', el => el.textContent), 'Dag Emma');
  await scaled.select('#comment-student', 'demo-2');
  assert.equal(await scaled.$eval('#comment-output', el => el.textContent), 'Dag Noor');
  await scaled.hover('#comment-read');
  assert.equal(await scaled.$eval('#comment-copy', el => getComputedStyle(el).opacity), '0');
  await scaled.hover('#comment-output');
  assert.equal(await scaled.$eval('#comment-copy', el => getComputedStyle(el).opacity), '1');
  await scaled.evaluate(() => {
    window.spoken = [];
    window.stops = 0;
    window.playback = [];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    speechSynthesis.getVoices = () => [{ lang: 'nl-BE', localService: false }];
    speechSynthesis.pause = () => window.playback.push('pause');
    speechSynthesis.resume = () => window.playback.push('resume');
    speechSynthesis.speak = utterance => window.spoken.push(utterance);
    speechSynthesis.cancel = () => window.stops++;
  });
  const spoken = () => scaled.evaluate(() => window.spoken.map(u => u.text));
  const finishSpeech = () => scaled.evaluate(() => window.spoken.at(-1).onend());
  await scaled.click('#comment-read');
  assert.deepEqual(await spoken(), []);
  assert.match(await scaled.$eval('#reader-status', el => el.textContent), /Gepauzeerd/);
  await scaled.click('#reader-play');
  assert.deepEqual(await spoken(), []);
  assert.match(await scaled.$eval('#reader-status', el => el.textContent), /Geen lokale Nederlandse stem/);
  await scaled.evaluate(() => { speechSynthesis.getVoices = () => []; });
  await scaled.click('#reader-play');
  assert.deepEqual(await spoken(), []);
  await scaled.evaluate(() => { speechSynthesis.getVoices = () => [{lang:'en-US',localService:true}]; });
  await scaled.click('#reader-play');
  assert.deepEqual(await spoken(), []);
  await scaled.evaluate(() => { speechSynthesis.getVoices = () => [
    {lang:'nl-NL',localService:true}, {lang:'nl-BE',localService:false}, {lang:'nl-BE',localService:true}
  ]; });
  await scaled.click('#reader-play');
  assert.deepEqual(await scaled.evaluate(() => [window.spoken[0].voice.lang, window.spoken[0].voice.localService]), ['nl-BE',true]);
  assert.equal(await scaled.$eval('#reader-play', el => el.innerText.trim()), 'Pauzeren');
  await scaled.click('#reader-play');
  assert.equal(await scaled.$eval('#reader-play', el => el.innerText.trim()), 'Afspelen');
  await scaled.click('#reader-play');
  assert.deepEqual(await scaled.evaluate(() => window.playback), ['pause', 'resume']);
  assert.deepEqual(await spoken(), ['Dag Noor']);
  await scaled.keyboard.press('Enter');
  assert.match(await scaled.$eval('#reader-student', el => el.textContent), /Noor/);
  await finishSpeech();
  assert.match(await scaled.$eval('#reader-student', el => el.textContent), /Noor/);
  await scaled.click('#reader-play');
  await finishSpeech();
  await scaled.keyboard.press('Enter');
  assert.match(await scaled.$eval('#reader-student', el => el.textContent), /Arthur/);
  assert.equal((await spoken()).at(-1), 'Dag Arthur');
  await finishSpeech();
  await scaled.click('#reader-close');
  await scaled.select('#comment-default', resultTemplate);
  await scaled.click('#comment-read');
  assert.match(await scaled.$eval('#reader-status', el => el.textContent), /ontbreekt/);
  await scaled.keyboard.press('Enter');
  await scaled.keyboard.press('Enter');
  await scaled.keyboard.press('Enter');
  assert.equal(await scaled.$eval('#reader', el => el.open), false);
  assert.deepEqual(await spoken(), ['Dag Noor', 'Dag Noor', 'Dag Arthur']);
  await scaled.select('#comment-student', 'demo-0');
  await scaled.click('#comment-read');
  assert.equal(await scaled.$eval('#reader-previous', el => el.disabled), true);
  await scaled.click('#reader-next');
  assert.equal(await scaled.$eval('#reader-text', el => el.textContent), 'Lucas 0 10 0 5');
  await scaled.click('#reader-previous');
  assert.deepEqual(await spoken(), ['Dag Noor', 'Dag Noor', 'Dag Arthur']);
  await scaled.click('#reader-play');
  assert.equal((await spoken()).at(-1), 'Emma 1 10 0,5 5');
  await finishSpeech();
  await scaled.keyboard.press('Enter');
  assert.equal((await spoken()).at(-1), 'Lucas 0 10 0 5');
  await scaled.click('#reader-previous');
  assert.equal(await scaled.evaluate(() => window.stops), 1);
  assert.equal((await spoken()).length, 5);
  await scaled.click('#reader-play');
  await scaled.keyboard.press('Escape');
  assert.equal(await scaled.evaluate(() => window.stops), 2);
  assert.equal(await scaled.$eval('#comment-dialog', el => el.open), true);
  await scaled.click('#comment-close');
  await scaled.evaluate(() => {
    HTMLAnchorElement.prototype.click = function () {
      window.xlsx = fetch(this.href).then(response => response.arrayBuffer());
    };
  });
  async function downloadExcel(selector, layout) {
    await scaled.click('#export');
    await scaled.click(selector);
    const bytes = Buffer.from(await scaled.evaluate(async () => Array.from(new Uint8Array(await window.xlsx))));
    assert.equal(bytes.readUInt32LE(0), 0x04034b50);
    if (process.env.XLSX_CHECK_DIR) await fs.writeFile(path.join(process.env.XLSX_CHECK_DIR, layout + '.xlsx'), bytes);
    return bytes;
  }
  const comments = await downloadExcel('#export-comments', 'comments');
  assert.ok(comments.includes('Emma 1 10 0,5 5') && !comments.includes('Dag Noor'));
  assert.ok(comments.includes('Onvolledig') && !comments.includes('{{'));
  async function checkExcel(layout) {
    const bytes = await downloadExcel('#excel', layout);
    assert.equal(bytes.includes('Taal hernoemd'), layout === 'detailed');
    assert.ok(bytes.includes('AVERAGE(') && bytes.includes('MEDIAN('));
  }
  await checkExcel('detailed');
  await scaled.click('#view-chart');
  assert.deepEqual(await scaled.$$eval('#chart-stats strong', els => els.map(el => el.textContent)),
    [graded[5].at(-1) + ' / 42', graded[6].at(-1) + ' / 42', graded[7].at(-1)]);
  await scaled.click('#chart-percent');
  assert.deepEqual(await scaled.$$eval('#chart-stats strong', els => els.map(el => el.textContent)), ['2,4%', '2,4%', '1 / 5']);
  await scaled.click('#view-boxplot');
  assert.deepEqual(await scaled.$$eval('.boxplot header strong', els => els.map(el => el.textContent)), ['Taal', 'Lectuur', 'Cultuur', 'Totaal']);
  assert.equal(await scaled.$eval('.boxplot .plot-summary strong', el => el.textContent), 'Mediaan 5%');
  assert.equal(await scaled.$eval('.boxplot.chart-total .plot-summary strong', el => el.textContent), 'Mediaan 2,4%');
  const scoreList = tab => tab.$$eval('.boxplot details[open] li', items =>
    items.map(li => [...li.children].map(el => el.textContent)));
  await scaled.click('.boxplot summary');
  assert.deepEqual(await scoreList(scaled), [['2. Janssens, Lucas', '0%'], ['1. De Smet, Emma', '10%']]);
  await scaled.click('#chart-points');
  assert.equal(await scaled.$eval('.boxplot .plot-summary strong', el => el.textContent), 'Mediaan 0,5');
  await scaled.setViewport({ width: 480, height: 700 });
  await scaled.click('.boxplot summary');
  assert.deepEqual(await scoreList(scaled), [['2. Janssens, Lucas', '0'], ['1. De Smet, Emma', '1']]);
  assert.ok(await scaled.$eval('#class-chart', chart => chart.scrollWidth <= chart.clientWidth));
  await scaled.setViewport({ width: 1024, height: 650 });
  await scaled.click('#view-chart');
  await scaled.click('#view-table');
  await scaled.click('#show-categories');
  await checkExcel('compact');
  assert.deepEqual(await scaled.$$eval('#class-results td.below-half', cells => cells.map(c => c.textContent)), ['1', '0', '0', '1', '0', '0*']);
  assert.deepEqual(await scaled.$$eval('#class-results thead th', cells => cells.map(th => th.textContent)),
    ['Leerling', 'Taal/ 10', 'Lectuur/ 20', 'Cultuur/ 12', 'Totaal/ 42']);
  assert.deepEqual(await results(), graded.map(row => [row[1], row[4], row[6], row[7]]));
  await scaled.click('#show-categories');
  assert.deepEqual(await results(), graded);
  await scaled.$eval('#class-results tbody', body => {
    for (let i = 0; i < 30; i++) body.append(body.rows[1].cloneNode(true));
  });
  assert.ok(await scaled.$eval('.class-scroll', el => el.clientHeight > innerHeight && el.scrollHeight === el.clientHeight));
  await scaled.setViewport({ width: 760, height: 650 });
  await scaled.waitForSelector('.class-scroll.wide', { timeout: 3000 });
  assert.ok(await scaled.$eval('.class-scroll', el => {
    el.scrollLeft = 100;
    return el.scrollLeft > 0 && el.scrollHeight === el.clientHeight && document.documentElement.scrollWidth <= innerWidth;
  }));
  await scaled.setViewport({ width: 1024, height: 650 });
  await scaled.click('[data-student="demo-0"]');

  async function commentBackup(selector) {
    await scaled.click('#export');
    await scaled.click(selector);
    return scaled.evaluate(async () => JSON.parse(new TextDecoder().decode(await window.xlsx)));
  }
  const portable = await commentBackup('#backup-setup');
  const full = await commentBackup('#backup');
  assert.equal(portable.exam.comments.templates.length, 2);
  assert.deepEqual(full.exam.comments.choices, {});
  assert.deepEqual(portable.exam.comments, { ...full.exam.comments, choices: {} });
  assert.deepEqual(portable.exam.scores, {});
  assert.ok(!JSON.stringify(portable).includes('demo-'));

  // Test the connected UI, RPC arguments, class filtering and context isolation.
  const connected = await browser.newPage();
  await connected.evaluateOnNewDocument(() => {
    const saved = JSON.parse(localStorage.getItem('mock-group-storage') || '{}');
    window.chrome = { scripting: { executeScript: async ({ args: [method, params] }) => [
      { result: await window.chrome.runtime.sendMessage({ method, params, direct: true }) }
    ] }, runtime: { sendMessage: async msg => {
      const { method, params } = msg; let result;
      if (method.startsWith('council') && !msg.direct)
        return { ok: false, error: 'Deze Smartschool-aanvraag is niet toegestaan.' };
      if (method === 'councilReports' && window.failList) return { ok: false, error: 'Failed to fetch' };
      if (method === 'getSessionUser') result = 42;
      else if (method === 'getNavigation') result = { currentWorkyear: 'test-year', navigation: [{ raw: 'Vijfde jaar', children: [{ raw: 'Latijn', children: ['A', 'B'].map((cls, i) => ({ raw: cls, crum: { path: `Vijfde jaar&#187;Latijn&#187;${cls}` }, data: [{ coursename: 'Latijn', data: { classID: String(i + 1), groupID: '2', modelID: '3', courseID: '4', ownerID: String(i + 10) } }] })).reverse() }] }] };
      else if (method === 'init') {
        if (!['3,2', '3,8'].includes(params[3].join(',')) || params[0][0] !== '4') throw new Error('Wrong init arguments');
        result = { left_0: { rowHeader: { sort: ['pupil_1_1', 'pupil_2_2'] }, stream: [{ r: 'pupil_1_1', v: '<span>Student A</span>' }, { r: 'pupil_2_2', v: '<span>Student B</span>' }] }, periods: [{ id: '5', name: 'ST1' }], reports: [{ id: '6', name: 'Rapport ST1', open: 1 }] };
      } else if (method === 'councilReports') {
        result = { lvsID: '9' + params[0], reports: [{ id: '6', name: 'ST1', kind: 'a', flag: 0 }] };
        if (params[0] === '2') result.reports.push({ id: '7', name: 'ST2', kind: 'a', flag: 0 });
      } else if (method === 'councilDetail') {
        const [cls, lvsID, report] = params;
        if (lvsID !== '9' + cls) throw new Error('Wrong class');
        result = { columns: Array.from({ length: 30 }, (_, i) => ({
          course: String(Math.min(i, 28) + 5), key: (i + 5) + '_1', title: 'Vak ' + Math.min(i, 28), name: i === 1 || i === 29 ? 'ST' : 'DW'
        })),
          pupils: Array.from({ length: 32 }, (_, i) => ({ uid: cls + i, name: 'Voorbeeldleerling met dubbele familienaam ' + i,
            scores: { '5_1': { text: report === '6' ? '72' : '83' },
              '6_1': { text: ['0', '72,5', '—'][i] ?? '-', low: i === 0 } } })),
          summaries: [{ name: 'Gemiddelde', scores: { '5_1': { text: '71,94' } } }] };
      } else if (method === 'getReportsResults') {
        result = { length: 255, cells: [{ r: 'pupil_1_1', p: [1, 6], v: 'Eerdere tekst' }, { r: 'pupil_2_2', p: [1, 6], v: '' }] };
      } else if (method === 'saveType') {
        (window.savedFeedback ??= []).push(params);
        result = { savedState: 1 };
      } else if (method === 'getEvaluations') {
        if (JSON.stringify(params) !== JSON.stringify(['5', 42, ['4'], '2', 0, ['3', '2']])) throw new Error('Wrong evaluation arguments');
        window.evaluationLoads = (window.evaluationLoads || 0) + 1;
        result = { head: window.emptyPeriod ? [] : [
          { evaluationID: '11', refID: '21', evaltype: 1, title: 'Woordenschat', short: 'WS', max: 3, date: '2026-12-01' },
          { evaluationID: '12', evaltype: '1', title: 'Lezen', short: 'L', max: '7,5', date: '2026-12-02' }
        ], details: { stream: [
          { r: 'pupil_2_2', c: '21', v: '<span raw="2.5">2,5</span>' },
          { r: 'pupil_1_1', c: '12', v: 7.5 }
        ] } };
        if (window.oldBridge) delete result.details;
      } else throw new Error('Unexpected RPC');
      if (method === 'getNavigation') result.navigation.push({ raw: 'Vijfde jaar', children: [{ raw: 'Andere groep', children: [{
        raw: 'C', data: [{ coursename: 'Latijn', data: { classID: '3', groupID: '8', modelID: '3', courseID: '4', ownerID: '12' } }]
      }] }] });
      if (method === 'init' && params[3][1] === '8') {
        result.left_0 = { stream: [{ r: 'pupil_3_3', v: 'Student C' }] };
        result.reports = [{ id: '9', name: 'Ander rapport' }];
      }
      return { ok: true, result, origin: 'https://test.smartschool.be' };
    } }, storage: { local: { get: async key => ({ [key]: structuredClone(saved[key]) }), set: async obj => {
      Object.assign(saved, structuredClone(obj));
      localStorage.setItem('mock-group-storage', JSON.stringify(saved));
    } } } };
  });
  connected.on('pageerror', e => errors.push(e.message));
  await connected.goto(`${base}?source=123`); await connected.waitForSelector('#no-exams:not([hidden])');
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 0);
  assert.equal(await connected.evaluate(() => localStorage.getItem('mock-group-storage')), null);
  await connected.select('#course', 'all');
  await connected.waitForSelector('#council table', { timeout: 3000 });
  await connected.evaluate(() => {
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download.startsWith('Klasoverzicht-')) return click.call(this);
      window.councilFile = fetch(this.href).then(r => r.blob()).then(blob => new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(blob);
      }));
    };
  });
  async function councilFile(format, filename) {
    await connected.evaluate(() => { window.councilFile = null; });
    await connected.click('#council-export');
    await connected.click('#council-export-dialog [value="' + format + '"]');
    await connected.waitForFunction(() => !!window.councilFile, { timeout: 8000 });
    const bytes = Buffer.from(await connected.evaluate(() => window.councilFile), 'base64');
    if (process.env.XLSX_CHECK_DIR) await fs.writeFile(path.join(process.env.XLSX_CHECK_DIR, filename), bytes);
    return bytes;
  }
  assert.deepEqual(await connected.$$eval('#council-results>section:first-child tfoot tr', rows =>
    rows.map(row => row.cells[1].textContent)), ['71,9', '72']);
  const allSheets = await councilFile('excel', 'council.xlsx');
  for (const token of ['sheet2.xml', 'Gemiddelde', 'Mediaan', 'AD3:AE3', '<v>36.25</v>', '<v>71.9</v>', '<v>0</v>'])
    assert.ok(allSheets.includes(token), token);
  const pdf = await councilFile('pdf', 'council.pdf');
  assert.ok(pdf.toString('ascii', 0, 5) === '%PDF-' && pdf.includes('/Count 4 ') && pdf.includes('%%EOF'));
  const layout = await connected.$eval('#council tbody tr', row => {
    const name = row.querySelector('th span'), range = document.createRange();
    range.selectNodeContents(name);
    return { lines: range.getClientRects().length, fits: name.scrollWidth <= name.clientWidth,
      scoreWidth: row.querySelector('td').offsetWidth };
  });
  assert.ok(layout.fits && layout.lines === 1 && layout.scoreWidth < 50, JSON.stringify(layout));
  const originalViewport = connected.viewport();
  await connected.setViewport({ width: 2048, height: 900 });
  assert.ok(await connected.$eval('#council .class-scroll', el => el.clientWidth > 1600 && el.scrollWidth === el.clientWidth));
  await connected.setViewport(originalViewport);
  for (const index of [0, 1]) {
    await connected.evaluate(i => {
      const table = document.querySelectorAll('#council table')[i];
      table.parentElement.scrollLeft = 260;
      window.scrollBy(0, table.getBoundingClientRect().top + 240);
    }, index);
    await connected.waitForFunction(i => {
      const table = document.querySelectorAll('#council table')[i];
      const [subjects, scores] = table.tHead.rows;
      const rect = el => el.getBoundingClientRect();
      const cell = scores.cells[9];
      return Math.abs(rect(subjects).top) < 1 && rect(scores).top === rect(subjects).bottom &&
        rect(cell).left === rect(table.tBodies[0].rows[0].cells[10]).left &&
        rect(subjects.cells[0]).left === rect(table.tBodies[0].rows[0].cells[0]).left &&
        document.elementFromPoint(rect(cell).left + 3, 5) === subjects.cells[10] &&
        (!i || rect(document.querySelector('#council thead')).bottom <= 0);
    }, { timeout: 3000 }, index);
  }
  await connected.evaluate(() => window.scrollTo(0, 0));
  const councilWidth = () => connected.$eval('#council .class-scroll', el => el.clientWidth);
  const withSidebar = await councilWidth();
  assert.equal(await connected.$$eval('#council .sidebar-toggle', buttons => buttons.length), 1);
  await connected.click('#council .sidebar-toggle');
  assert.ok(await councilWidth() > withSidebar);
  assert.deepEqual(await connected.$$eval('#council h2', els => els.map(el => el.textContent)), ['A', 'B']);
  await connected.select('#report', 'report:7');
  assert.ok(await connected.$('#student-sidebar[hidden]'));
  await connected.click('#council .sidebar-toggle[aria-expanded="false"]');
  assert.equal(await councilWidth(), withSidebar);
  assert.match(await connected.$eval('#council-results section p', el => el.textContent), /Geen rapport/);
  assert.equal(await connected.$eval('#council tbody td', el => el.textContent), '83');
  await connected.select('#class', '2');
  assert.equal(await connected.$$eval('#council h2', els => els.length), 1);
  assert.equal(await connected.$eval('#report', el => el.value), 'report:7');
  await connected.click('#council-view-chart');
  assert.equal(await connected.$$eval('.council-chart .chart-pupil', els => els.length), 32);
  assert.equal(await connected.$eval('.chart-pupil .chart-row strong', el => el.textContent), '83');
  await connected.select('.council-chart select', 'type:DW');
  assert.equal(await connected.$eval('.council-chart .chart-pupil', el => el.querySelectorAll('.chart-row').length), 28);
  await connected.select('.council-chart select', '1');
  const filtered = await councilFile('excel', 'council-single.xlsx');
  assert.ok(!filtered.includes('sheet2.xml') && filtered.includes('Vak 28') && filtered.includes('ST2'));
  assert.equal(await connected.$eval('.council-chart .below-half strong', el => el.textContent), '0');
  assert.match(await connected.$eval('.council-chart .chart-heading', el => el.textContent), /Gemiddelde 36,3 · Mediaan 36,25 · 2 scores/);
  await connected.click('#council-view-boxplot');
  assert.equal(await connected.$eval('.council-chart .plot-summary strong', el => el.textContent), 'Mediaan 36,25');
  await connected.click('.council-chart summary');
  const testName = i => 'Voorbeeldleerling met dubbele familienaam ' + i;
  assert.deepEqual(await scoreList(connected), [[testName(0), '0'], [testName(1), '72,5']]);
  await connected.select('.council-chart select', 'all');
  await connected.click('.council-chart summary');
  assert.deepEqual(await scoreList(connected), Array.from({ length: 32 }, (_, i) => [testName(i), '83']));
  assert.equal(await connected.$$eval('.council-chart .boxplot', els => els.length), 30);
  assert.match(await connected.$eval('.council-chart .boxplot:last-child', el => el.textContent), /Geen numerieke scores/);
  await connected.click('#students button');
  assert.ok(await connected.$('.council-chart .chart-pupil.selected'));
  await connected.click('#council-view-table');
  const filterButton = '.filter-council';
  const applyFilter = async () => {
    await connected.click('#filter-apply');
    await connected.waitForSelector('#filter-subjects:empty');
  };
  await connected.click(filterButton);
  assert.equal(await connected.$$eval('.filter-subject>label input:checked', els => els.length), 29);
  assert.equal(await connected.$$eval('.filter-options input:checked', els => els.length), 30);
  await connected.click('#filter-types input');
  assert.ok(await connected.$eval('.filter-subject:last-child>label input', el => el.indeterminate));
  await connected.click('#filter-none');
  assert.ok(await connected.$('#filter-apply:disabled'));
  await connected.click('.filter-subject:nth-child(2)>label input');
  await connected.$eval('.filter-subject:last-child .filter-options input', el => el.click());
  await applyFilter();
  assert.deepEqual(await connected.$$eval('#council th[scope=colgroup]', els => els.map(el => [el.textContent, el.colSpan])),
    [['Vak 1', 1], ['Vak 28', 1]]);
  assert.deepEqual(await connected.$$eval('#council th[scope=col]', els => els.map(el => el.textContent)), ['ST', 'DW']);
  assert.equal(await connected.$eval('#council tfoot td', el => el.textContent), '36,3');
  await connected.click('#council-view-boxplot');
  assert.equal(await connected.$$eval('.council-chart .boxplot', els => els.length), 2);
  await connected.click('#council-view-chart');
  assert.equal(await connected.$eval('.council-chart select', el => el.options.length), 3);
  const subset = await councilFile('excel', 'subset.xlsx');
  assert.ok(subset.includes('Vak 28') && !subset.includes('Vak 0') && subset.includes('<v>36.25</v>'));
  const subsetPdf = await councilFile('pdf', 'subset.pdf');
  assert.ok(subsetPdf.includes('/Count 1 '));
  await connected.click(filterButton);
  await connected.click('#filter-all');
  await connected.keyboard.press('Escape');
  await connected.waitForSelector('#filter-subjects:empty');
  assert.equal(await connected.$$eval('#council th[scope=col]', els => els.length), 2);
  await connected.click(filterButton);
  await connected.click('#filter-all');
  await applyFilter();
  await connected.click('#council-view-table');
  assert.equal(await connected.$$eval('#council th[scope=col]', els => els.length), 30);
  await connected.click('#students button');
  assert.ok(await connected.$('#council tr.selected'));
  await connected.evaluate(() => { window.failList = true; });
  await connected.click('#council-refresh');
  await connected.waitForSelector('#report:not(:disabled)');
  assert.deepEqual(await connected.$$eval('#report option', els => els.map(el => el.value)), ['report:6', 'report:7']);
  assert.equal(await connected.$eval('#report', el => el.value), 'report:7');
  await connected.evaluate(() => { window.failList = false; });
  await connected.select('#report', 'report:6');
  await connected.waitForSelector('#council tbody td');
  assert.equal(await connected.$eval('#council tbody td', el => el.textContent), '72');
  await connected.select('#class', 'all');
  await connected.select('#course', '4');
  await connected.waitForSelector('#new-exam:not(:disabled)', { timeout: 3000 });
  assert.equal(await connected.evaluate(() => localStorage.getItem('mock-group-storage')), null);
  await connected.click('#new-exam');
  assert.equal(await connected.$('.edit-section, #categories button'), null);
  const managerVisible = () => connected.$eval('#category-editor', el => !!el.offsetHeight);
  assert.equal(await managerVisible(), false);
  await connected.click('#exam-form button[type="submit"]');
  assert.match(await connected.$eval('#editor-error', el => el.textContent), /onderdeel/);
  await connected.click('#add-section');
  assert.equal(await connected.$eval('[data-field="name"]', el => el.value), '');
  assert.equal(await connected.$('.edit-question'), null);
  await connected.type('[data-field="name"]', 'Woordenschat');
  await connected.type('[data-field="abbreviation"]', 'WS1');
  await connected.click('[data-quick="0"]');
  await connected.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ù', bubbles: true })));
  await connected.keyboard.press('Escape');
  assert.equal(await connected.$('.edit-question select'), null);
  assert.equal(await managerVisible(), false);
  await connected.click('[data-field="useCategories"]');
  assert.equal(await managerVisible(), true);
  assert.equal(await connected.$eval('[data-quick="0"]', el => el.disabled), true);
  assert.equal(await connected.$eval('.edit-question select', el => el.validity.valueMissing), true);
  await connected.type('#category-name', 'Test');
  await connected.click('#add-category');
  await connected.click('#categories button:not([data-action])');
  assert.equal(await connected.$('#categories button'), null);
  await connected.click('[data-field="useCategories"]');
  assert.equal(await managerVisible(), false);
  assert.equal(await connected.$('.edit-question select'), null);
  assert.match(await connected.$eval('.edit-section summary', el => el.textContent), /Woordenschat \(WS1\)/);
  await connected.click('#exam-form button[type="submit"]');
  assert.deepEqual(await connected.$$eval('#class option', els => els.map(el => el.textContent)), ['Alle', 'A', 'B']);
  assert.equal(await connected.$eval('#class', el => el.value), 'all');
  assert.deepEqual(await connected.$$eval('#course option', els => els.map(el => el.textContent)), ['Latijn', 'Alle']);
  assert.equal(await connected.$$eval('.student', els => els.length), 2);
  assert.deepEqual(await connected.$$eval('#students .student-class, #students strong', els => els.map(el => el.textContent)),
    ['A', 'Student A', 'B', 'Student B']);
  await connected.type('#search', 'Student B');
  assert.deepEqual(await connected.$$eval('.student-class', els => els.map(el => el.textContent)), ['B']);
  await connected.$eval('#search', el => { el.value = ''; el.dispatchEvent(new Event('input')); el.blur(); });
  assert.equal(await connected.$eval('#student-name', el => el.textContent), 'Student A');
  await connected.keyboard.press('j');
  await connected.keyboard.press('x');
  assert.equal(await connected.$eval('#student-name', el => el.textContent), 'Student B');
  await connected.select('#class', '2');
  assert.equal(await connected.$$eval('.student', els => els.length), 1);
  assert.equal(await connected.$('.student-class'), null);
  await connected.click('#export');
  assert.equal(await connected.$eval('#export-scope', el => el.textContent), 'Alleen klas B.');
  await connected.click('#export-dialog [aria-label="Sluiten"]');
  await connected.waitForFunction(() => document.querySelector('#student-name').textContent === 'Student B');
  assert.match(await connected.$eval('#total', el => el.textContent), /^0 \/ 3/);
  await connected.keyboard.press('l');
  await connected.click('#edit-exam');
  await connected.$eval('#edit-name', el => { el.value = 'Groepsexamen'; });
  await connected.click('#exam-form button[type="submit"]');
  await connected.select('#class', '1');
  assert.equal(await connected.$eval('#exam-select option:checked', el => el.textContent), 'Groepsexamen');
  await connected.waitForFunction(() => document.querySelector('#student-name').textContent === 'Student A');
  assert.match(await connected.$eval('#total', el => el.textContent), /^1 \/ 3/);
  await connected.reload(); await connected.waitForSelector('.question.active');
  assert.match(await connected.$eval('.section-head', el => el.textContent), /Woordenschat \(WS1\)/);
  await connected.click('#show-class');
  assert.equal(await connected.$eval('#class-results th[scope="colgroup"]', el => el.textContent), 'Woordenschat (WS1)');
  assert.deepEqual(await connected.$$eval('#class-results tbody', groups => groups.map(group =>
    [group.querySelector('[scope="rowgroup"]').textContent, group.querySelector('[scope="row"]').textContent, group.querySelector('td').textContent])),
    [['A', 'Student A', '1'], ['B', 'Student B', '2']]);
  await connected.select('#class', '2');
  assert.equal(await connected.$$eval('#class-results tbody tr', rows => rows.length), 1);
  await connected.click('#view-chart');
  assert.deepEqual(await connected.$$eval('#chart-bars strong', els => els.map(el => el.textContent)), ['2 / 3']);
  await connected.select('#class', 'all');
  assert.deepEqual(await connected.$$eval('#chart-bars h3', els => els.map(el => el.textContent)), ['A', 'B']);
  await connected.click('#view-boxplot');
  assert.equal(await connected.$eval('.boxplot .plot-summary strong', el => el.textContent), 'Mediaan 1,5');
  await connected.select('#class', '2');
  assert.equal(await connected.$eval('.boxplot .plot-summary strong', el => el.textContent), 'Mediaan 2');
  await connected.click('#view-table');
  await connected.click('#comments');
  for (const name of ['Standaard', 'Alternatief']) {
    await connected.click('#comment-new');
    await connected.type('#comment-name', name);
    await connected.type('#comment-body', name + ' {{Totaalscore}}');
    await connected.click('#comment-save');
  }
  await connected.click('#comment-close');
  await connected.click('#push');
  await connected.click('#publish-comments');
  await connected.waitForSelector('#feedback-list input:checked', { timeout: 3000 });
  assert.equal(await connected.$$eval('#feedback-list input:checked', inputs => inputs.length), 2);
  assert.match(await connected.$eval('#feedback-confirm', el => el.textContent), /1 bestaande/);
  assert.equal(await connected.evaluate(() => window.savedFeedback), undefined);
  await connected.click('#feedback-confirm');
  await connected.waitForFunction(() => document.querySelector('#feedback-status').textContent.includes('opgeslagen voor 2'), { timeout: 3000 });
  assert.deepEqual(await connected.evaluate(() => window.savedFeedback.map(p => p.slice(2, 4))),
    [['pupil_1_1', 'Standaard 1'], ['pupil_2_2', 'Standaard 2']]);
  await connected.click('#feedback-close');
  assert.equal(await connected.$eval('#class', el => el.value), '2');
  await connected.click('[data-student="pupil_2_2"]');
  await connected.select('#report', 'report:6');
  await connected.waitForFunction(() => document.querySelector('#report').disabled === false);
  assert.equal(await connected.$eval('#no-exams', el => el.hidden), false);
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 0);
  assert.equal(await connected.evaluate(() => window.evaluationLoads), undefined);
  await connected.click('#show-class');
  assert.equal(await connected.$eval('#comments', el => el.hidden), true);
  const loadEvaluations = async () => {
    await connected.click('#open-import');
    assert.ok(await connected.$('#import-dialog[open] #load-evaluations'));
    assert.equal(await connected.$('#class-overview #load-evaluations'), null);
    await connected.click('#load-evaluations');
    assert.equal(await connected.$eval('#import-dialog', el => el.open), false);
    await connected.waitForFunction(() => !document.querySelector('#load-evaluations').disabled);
  };
  await connected.evaluate(() => { window.emptyPeriod = true; });
  await loadEvaluations();
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 0);
  assert.match(await connected.$eval('#notice', el => el.textContent), /Geen puntenevaluaties/);
  await connected.evaluate(() => { window.emptyPeriod = false; });
  await connected.evaluate(() => { window.oldBridge = true; });
  await loadEvaluations();
  assert.match(await connected.$eval('#notice', el => el.textContent), /chrome:\/\/extensions/);
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 0);
  await connected.evaluate(() => { window.oldBridge = false; });
  await loadEvaluations();
  assert.deepEqual(await connected.$$eval('#class-results th[scope="colgroup"]', nodes => nodes.map(n => n.textContent)), ['Woordenschat (WS)', 'Lezen (L)']);
  await connected.click('[data-student="pupil_2_2"]');
  assert.equal(await connected.$$eval('.mistakes', els => els.length), 2);
  assert.equal(await connected.$eval('#total', el => el.textContent), '2,5 / 10,5');
  assert.equal(await connected.$eval('[data-deduction]', el => el.firstChild.textContent.trim()), '−0,5');
  assert.equal(await connected.$eval('.section-date', el => el.textContent), '01/12/2026');
  await connected.click('[data-question="0"]');
  await connected.keyboard.press('j');
  await connected.click('#show-class');
  await loadEvaluations();
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 2);
  await connected.select('#exam-select', await connected.$eval('#exam-select option', el => el.value));
  assert.equal(await connected.$eval('#class-results tbody td', el => el.textContent), '1,5*');
  await connected.select('#class', '1');
  assert.deepEqual(await connected.$$eval('#class-results tbody td', els => els.map(el => el.textContent)), ['—', '7,5', '7,5*']);
  // Simulate two older class-specific stores with independent scores and identical exam names.
  await connected.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('mock-group-storage'));
    const groupKey = Object.keys(saved).find(key => key.endsWith('|all|4|period:5'));
    const original = saved[groupKey];
    delete saved[groupKey];
    for (const id of ['1', '2']) {
      const old = structuredClone(original);
      const pupil = 'pupil_' + id + '_' + id;
      old.exams[0].scores = { [pupil]: old.exams[0].scores[pupil] };
      saved[groupKey.replace('|all|', '|' + id + '|')] = old;
    }
    localStorage.setItem('mock-group-storage', JSON.stringify(saved));
  });
  await connected.reload(); await connected.waitForSelector('.question.active');
  assert.deepEqual(await connected.$$eval('#exam-select option', els => els.map(el => el.textContent)), ['Groepsexamen (A)', 'Groepsexamen (B)']);
  assert.equal(await connected.$eval('#total', el => el.textContent), '1 / 3');
  await connected.select('#exam-select', await connected.$eval('#exam-select option:last-child', el => el.value));
  await connected.click('[data-student="pupil_2_2"]');
  assert.equal(await connected.$eval('#total', el => el.textContent), '2 / 3');
  await connected.reload(); await connected.waitForSelector('.question.active');
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 2);
  await connected.select('#class', '2');
  const deleteExam = async accept => {
    const prompt = new Promise(resolve => connected.once('dialog', async dialog => {
      const message = dialog.message();
      if (accept) await dialog.accept(); else await dialog.dismiss();
      resolve(message);
    }));
    await connected.click('#delete-exam');
    return prompt;
  };
  assert.match(await deleteExam(false), /Groepsexamen \(B\).*alle klassen/s);
  assert.equal(await connected.$eval('#total', el => el.textContent), '2 / 3');
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 2);
  await deleteExam(true);
  await connected.reload(); await connected.waitForSelector('.question.active');
  assert.deepEqual(await connected.$$eval('#exam-select option', els => els.map(el => el.textContent)), ['Groepsexamen (A)']);
  assert.equal(await connected.$eval('#total', el => el.textContent), '1 / 3');
  await connected.click('#show-class');
  await deleteExam(true);
  await connected.reload(); await connected.waitForSelector('#no-exams:not([hidden])', { timeout: 5000 });
  assert.equal(await connected.$eval('#delete-exam', el => el.disabled), true);
  await connected.click('#new-exam');
  await connected.waitForSelector('#editor[open]');
  await connected.click('#cancel-editor');
  assert.equal(await connected.$$eval('#exam-select option', els => els.length), 0);
  for (const data of [portable, full]) {
    await connected.evaluate(data => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([JSON.stringify(data)], 'exam.json', { type: 'application/json' }));
      const input = document.querySelector('#import');
      input.files = transfer.files;
      input.dispatchEvent(new Event('change'));
    }, data);
    await connected.waitForFunction(count => document.querySelector('#exam-select').options.length === count,
      { timeout: 5000 }, data === portable ? 1 : 2);
    assert.equal(await connected.$eval('#total', el => el.textContent), '0 / 42');
    await connected.click('#questions .question');
    await connected.keyboard.type('jjjj');
    await connected.click('#show-class');
    await connected.click('#comments');
    assert.equal(await connected.$eval('#comment-default', el => el.value), portable.exam.comments.defaultId);
    assert.equal(await connected.$eval('#comment-output', el => el.textContent), 'Student 3,5 10 2 5');
    assert.equal(await connected.$('#comment-choice'), null);
    await connected.click('#comment-close');
    await connected.click('[data-student="pupil_1_1"]');
  }
  const copySetup = async (target, report) => {
    await connected.click('#export');
    await connected.click('#copy-setup');
    assert.equal(await connected.$('#copy-report option[value="period:5"]'), null);
    if (target) await connected.select('#copy-course', target);
    await connected.waitForSelector(`#copy-report option[value="${report}"]`, { timeout: 3000 });
    await connected.select('#copy-report', report);
    await connected.click('#copy-confirm');
    await connected.waitForSelector('#copy-dialog:not([open])', { timeout: 3000 });
  };
  await copySetup(null, 'report:6');
  await copySetup('3:8:4', 'report:9');
  await copySetup('3:8:4', 'report:9');
  assert.equal(await connected.$eval('#report', el => el.value), 'period:5');
  const savedCopies = await connected.evaluate(() => JSON.parse(localStorage.getItem('mock-group-storage')));
  const stores = suffix => Object.entries(savedCopies).find(([key]) => key.endsWith(suffix))[1];
  const sourceExam = stores('|3|2|all|4|period:5').exams.at(-1);
  assert.ok(Object.keys(sourceExam.scores).length);
  const other = stores('|3|8|all|4|report:9').exams;
  assert.equal(other.length, 2);
  assert.notEqual(other[0].name, other[1].name);
  for (const copy of [stores('|3|2|all|4|report:6').exams.at(-1), ...other]) {
    assert.notEqual(copy.id, sourceExam.id);
    assert.deepEqual(copy.sections, sourceExam.sections);
    assert.deepEqual(copy.comments, sourceExam.comments);
    assert.deepEqual(copy.scores, {});
  }
  await connected.select('#direction', '3:8');
  await connected.waitForSelector('#report:not(:disabled) option[value="report:9"]');
  await connected.select('#report', 'report:9');
  await connected.waitForSelector('.question.active', { timeout: 3000 });
  assert.equal(await connected.$eval('#total', el => el.textContent), '0 / 42');
  assert.deepEqual(errors, []);
  console.log('Browser checks passed: exact shortcuts, auto advance, zero, undo, focus protection, per-pupil scores, persistence, maximum validation, keyboard clearing, CSV export, backup restoration, cross-context template import, responsive layout, session-backed RPC, class filtering and class/report isolation.');
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
