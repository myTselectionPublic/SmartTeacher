// Rebuild original canvas artwork and capture only the isolated fictional demo.
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const root = path.resolve(import.meta.dirname, '..');
const files = new Set(['app.html', 'app.js', 'styles.css', 'core.js', 'comments.js', 'excel.js', 'icon.js', 'privacy.html', ...[16,32,48,128].map(s => `icons/icon-${s}.png`)]);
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
  const promo = await page.evaluate(async () => {
    const { drawIcon } = await import('./icon.js');
    const canvas = document.createElement('canvas'); canvas.width=440; canvas.height=280;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle='#f5f6f8'; ctx.fillRect(0,0,440,280);
    ctx.fillStyle='#0067ad'; ctx.fillRect(0,0,440,9);
    ctx.save(); ctx.translate(28,36); drawIcon(ctx,1,62); ctx.restore();
    ctx.fillStyle='#17334d'; ctx.font='600 33px "Segoe UI", Arial'; ctx.fillText('SmartTeacher',108,78);
    ctx.font='600 27px "Segoe UI", Arial';
    ctx.fillText('Meer aandacht',28,150); ctx.fillText('voor het nakijken.',28,185);
    ctx.fillStyle='#51606f'; ctx.font='16px "Segoe UI", Arial'; ctx.fillText('Examenpunten met AZERTY-sneltoetsen',28,226);
    ctx.font='12px "Segoe UI", Arial'; ctx.fillText('Onafhankelijke extensie voor Smartschool',28,254);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await fs.writeFile(path.join(root,'store-assets/promo-440x280.png'), Buffer.from(promo,'base64'));
  await page.goto(`${origin}/app.html?demo=1`);
  await page.waitForSelector('.question.active');
  for (const [index,keys] of ['jllmlkljllmk','nnjljnljkljh','llmmlmlklmlm','jkljkljkljkl','mmmmllmmmmll'].entries()) {
    await page.click(`.student[data-student="demo-${index}"]`);
    await page.keyboard.type(keys);
  }
  await page.click('.student[data-student="demo-0"]');
  await page.evaluate(() => window.scrollTo(0,0));
  await page.evaluate(() => document.querySelectorAll('#toasts button').forEach(el => el.click()));
  await page.screenshot({path:path.join(root,'store-assets/01-scoring-1280x800.png')});
  await page.click('#show-class');
  await page.waitForSelector('#class-overview:not([hidden])');
  await page.screenshot({path:path.join(root,'store-assets/02-class-overview-1280x800.png')});
  await page.click('#comments');
  await page.click('#comment-new');
  await page.type('#comment-name','Algemene feedback');
  await page.click('#comment-insert-all');
  await page.click('#comment-save');
  await page.evaluate(() => { document.querySelector('#comment-body').scrollTop=0; document.querySelector('#comment-dialog').scrollTop=0; });
  await page.evaluate(() => document.querySelectorAll('#toasts button').forEach(el => el.click()));
  await page.screenshot({path:path.join(root,'store-assets/03-comments-1280x800.png')});
  const privacy = await page.goto(`${origin}/privacy.html`);
  assert.equal(privacy.status(),200);
  assert.equal(await page.$eval('html',el=>el.lang),'nl');
  assert.deepEqual(unexpected,[], 'Asset capture must not contact external services');
  console.log('Generated 4 extension icons, store icon, promotional tile and 3 fictional demo screenshots; privacy page loaded; no external requests.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
