import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');

test('store release includes its manifest resources and complete runtime module graph', () => {
  const reserved = fs.readdirSync(root).filter(name => name.startsWith('_') && name !== '_locales');
  assert.deepEqual(reserved, [], 'Reserved names prevent Chrome from loading the unpacked project root');
  const manifest = JSON.parse(read('manifest.json'));
  assert.equal(manifest.version,JSON.parse(read('package.json')).version);
  assert.ok(manifest.description.length <= 132);
  assert.ok(read('store/SUBMISSION.md').split(/\r?\n/).includes('**Summary (also in manifest):** ' + manifest.description));
  const packaging = read('package.ps1');
  const allowlist = [...packaging.match(/\$extensionFiles = @\(([^\n]+)\)/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
  assert.equal(allowlist.length,new Set(allowlist).size);
  assert.ok(!allowlist.some(file=>/AIGEN|AGENTS|node_modules|tests\/|store\/|store-assets|\.har$|examen-import/.test(file)));
  for (const file of ['LICENSE','privacy.html',manifest.background.service_worker,...Object.values(manifest.icons),...Object.values(manifest.action.default_icon)]) assert.ok(allowlist.includes(file),file);
  for (const file of allowlist) {
    assert.ok(fs.statSync(path.join(root,file)).isFile(),file);
    if (file.endsWith('.js')) for (const ref of read(file).matchAll(/from ['"]\.\/([^'"]+)['"]/g)) assert.ok(allowlist.includes(ref[1]),`${file} imports missing ${ref[1]}`);
  }
  for (const [size,file] of Object.entries(manifest.icons)) {
    const bytes=fs.readFileSync(path.join(root,file));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),Number(size)); assert.equal(bytes.readUInt32BE(20),Number(size));
  }
  const html=read('app.html');
  assert.match(html,/href="privacy.html"/);
  assert.match(html,/href="icons\/icon-32.png"/);
});

test('submission images have required dimensions and no embedded pupil metadata', () => {
  const assets = [['store-icon-128.png',128,128],['promo-440x280.png',440,280],['marquee-1400x560.png',1400,560],
    ...['01-scoring','02-class-overview','03-comments','04-graph','05-subjects'].map(name=>[`${name}-1280x800.png`,1280,800])];
  for (const [file,width,height] of assets) {
    const bytes=fs.readFileSync(path.join(root,'store-assets',file));
    assert.equal(bytes.readUInt32BE(16),width,file); assert.equal(bytes.readUInt32BE(20),height,file);
    let offset=8;
    while (offset<bytes.length) {
      const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8);
      assert.ok(!['tEXt','zTXt','iTXt','eXIf'].includes(type),`${file}: unexpected metadata ${type}`);
      offset+=12+length;
    }
    assert.equal(offset,bytes.length);
  }
});
