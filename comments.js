import { uid, commentFields, previewComment, selectedComment, sectionCategories } from './core.js';

function commentLayout(exam, fields) {
  const sections = new Map(exam.sections.map(section => [section.id, {
    name: section.name,
    showCategories: sectionCategories(section).length > 1
  }]));
  const lines = [`Dag ${fields[0].token},`];
  // commentFields pairs each score with its maximum in exam order.
  for (let i = 1; i < fields.length; i += 2) {
    const { token, sectionId, category } = fields[i];
    const score = `${token}/${fields[i + 1].token}`;
    const section = sections.get(sectionId);
    if (category === undefined) lines.push('', `${section?.name ?? 'Totaal'}: ${score}`);
    else if (section.showCategories) lines.push(`  • ${category}: ${score}`);
  }
  return lines.join('\n');
}

export function initComments({ exam, pupils, persist, destination }) {
  const el = key => document.getElementById('comment-' + key);
  const dialog = el('dialog'), body = el('body'), name = el('name');
  let data, roster, fields, editing, dirty, school, wholeGroup;
  const student = () => roster.find(s => s.id === el('student').value);
  const find = id => data.templates.find(t => t.id === id);
  const selected = () => selectedComment(data);
  const status = text => { el('status').textContent = text; };
  const discard = () => !dirty || confirm('Niet-opgeslagen wijzigingen aan de tekst verwerpen?');
  function options(key, label, value) {
    const select = el(key);
    select.replaceChildren(new Option(label, ''), ...data.templates.map(t => new Option(t.name, t.id)));
    select.value = value || '';
  }
  function draft() {
    const used = fields.filter(f => f.key && body.value.includes(f.token));
    return { id: editing?.id, name: name.value.trim(), body: body.value, fields: used };
  }
  function preview() {
    const result = previewComment(exam(), student(), draft());
    const assigned = editing && editing === selected() && !dirty;
    document.getElementById('preview-label').textContent = assigned ? 'Gekozen vakcommentaar' : 'Voorbeeld van de tekst';
    el('output').textContent = result.text || 'Schrijf of kies een tekst om het voorbeeld te zien.';
    el('copy').disabled = !result.text.trim() || result.incomplete;
    el('copy-all').disabled = !body.value.trim();
    status(result.incomplete ? 'Controleer de gemarkeerde velden. Een score is onvolledig of een veld bestaat niet meer.' : '');
  }
  function edit(template) {
    editing = template;
    dirty = false;
    options('list', 'Nieuwe tekst', template?.id);
    name.value = template?.name ?? '';
    // Rebuild readable field labels from stable IDs after a section rename or reorder.
    body.value = template?.body.replace(/\{\{[^{}]+\}\}/g, token => {
      const old = template.fields.find(f => f.token === token);
      if (!old) return token;
      return fields.find(f => f.sectionId === old.sectionId && f.category === old.category && f.key === old.key)?.token
        ?? '{{Vervallen: ' + token.slice(2, -2) + '}}';
    }) ?? '';
    el('delete').disabled = !template;
    options('default', 'Geen standaard', data.defaultId);
    preview();
  }
  function openEditor(group = false) {
    wholeGroup = group;
    data = structuredClone(exam().comments ?? { templates: [], defaultId: '', choices: {} });
    roster = pupils(group);
    school = destination();
    el('push').hidden = !school;
    el('push').textContent = group ? 'Standaardtekst voor de hele groep controleren' : 'Opslaan in Smartschool';
    fields = commentFields(exam());
    el('field').replaceChildren(...fields.map(f => new Option(f.token.slice(2, -2), f.token)));
    el('student').replaceChildren(...roster.map(s => new Option(s.label, s.id)));
    edit(selected() ?? data.templates[0]);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  document.getElementById('comments').onclick = () => openEditor();
  function save() {
    exam().comments = structuredClone(data);
    persist();
  }
  dialog.oncancel = event => { if (!discard()) event.preventDefault(); };
  el('close').onclick = () => { if (discard()) dialog.close(); };
  name.oninput = body.oninput = () => { dirty = true; preview(); };
  function insert(text) {
    body.setRangeText(text, body.selectionStart, body.selectionEnd, 'end');
    body.focus();
    dirty = true;
    preview();
  }
  el('insert').onclick = () => insert(el('field').value);
  el('insert-all').onclick = () => {
    const before = body.value.slice(0, body.selectionStart);
    const after = body.value.slice(body.selectionEnd);
    insert((before && !before.endsWith('\n') ? '\n\n' : '') + commentLayout(exam(), fields)
      + (after && !after.startsWith('\n') ? '\n\n' : ''));
  };
  el('list').onchange = () => {
    if (discard()) edit(find(el('list').value));
    else el('list').value = editing?.id ?? '';
  };
  el('new').onclick = () => { if (discard()) { edit(); name.focus(); } };
  el('save').onclick = () => {
    const t = draft();
    if (!t.name || !t.body.trim()) return status('Vul een naam en een tekst in.');
    if (data.templates.some(other => other !== editing && other.name === t.name)) return status('Kies een unieke naam.');
    if (editing) Object.assign(editing, t);
    else {
      t.id = uid();
      data.templates.push(t);
      if (data.templates.length === 1) data.defaultId = t.id;
      editing = t;
    }
    save();
    edit(editing);
    if (!el('status').textContent) status('Tekst opgeslagen.');
  };
  el('delete').onclick = () => {
    if (!editing || !confirm(`“${editing.name}” verwijderen?`)) return;
    data.templates = data.templates.filter(t => t !== editing);
    if (data.defaultId === editing.id) data.defaultId = '';
    save();
    edit(selected() ?? data.templates[0]);
  };
  el('student').onchange = preview;
  el('default').onchange = () => {
    if (!discard()) {
      el('default').value = data.defaultId;
      return;
    }
    data.defaultId = el('default').value;
    save();
    edit(selected());
  };
  el('copy-all').onclick = async () => {
    try {
      await navigator.clipboard.writeText(body.value);
      status('Volledige commentaartekst gekopieerd, inclusief velden.');
    } catch {
      body.focus();
      body.select();
      status('Druk op Ctrl+C om de geselecteerde tekst te kopiëren.');
    }
  };
  el('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(el('output').textContent);
      status('Gekopieerd. Plak de tekst in Smartschool.');
    } catch { status('Selecteer de voorbeeldtekst en kopieer met Ctrl+C.'); }
  };
  el('push').onclick = () => {
    if (!school) return;
    if (dirty || !editing) return status('Sla de tekst eerst op of kies een opgeslagen tekst.');
    if (!school.report) return status('Geen uniek rapport gevonden voor deze periode. Kies een rapport in het hoofdvenster bij Rapport / periode.');
    const template = wholeGroup ? selected() : editing;
    if (!template) return status('Kies eerst een standaardtekst bij Standaard voor dit rapport.');
    reviewComments(exam(), roster, template, school.report, school, wholeGroup);
  };
  initReader(exam, () => roster, () => el('student').selectedIndex);
  return () => {
    const target = destination();
    if (!target) return;
    const template = selectedComment(exam().comments);
    if (!template) {
      openEditor(true);
      status('Maak een tekst aan of kies een standaardtekst bij Standaard voor dit rapport.');
      return;
    }
    if (!target.report) {
      openEditor(true);
      status('Geen uniek rapport gevonden voor deze periode. Kies een rapport in het hoofdvenster bij Rapport / periode.');
      return;
    }
    reviewComments(exam(), pupils(true), template, target.report, target, true);
  };
}

export function commentPlan(exam, roster, template, reportID, data) {
  const limit = Number(data.length) || 255;
  return roster.map(pupil => {
    const { text, incomplete } = previewComment(exam, pupil, template);
    const cells = data.cells.filter(c => c.r === pupil.id);
    const cell = cells[0];
    let skip = '';
    if (incomplete || !text.trim()) skip = 'Onvolledige tekst';
    else if (limit > 0 && text.length > limit) skip = `Te lang (${text.length}/${limit})`;
    else if (cells.length !== 1 || Number(cell.p?.[0]) !== 1 || String(cell.p?.[1]) !== reportID ||
      typeof cell.v !== 'string' || pupil.id.split('_')[2] !== String(pupil.classID)) skip = 'Geen bewerkbaar rapportveld';
    const value = cell?.v ?? '';
    const existing = /\btooltip\s*=\s*["'][^"']+/i.test(value) ||
      !!String(value).replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/gi, ' ').trim();
    return { pupil, text, skip, existing, value };
  });
}

async function reviewComments(exam, roster, template, report, school, wholeGroup) {
  const { account, course, classes, request } = school;
  const path = [course.modelID, course.groupID], reportID = report.rpcId;
  const part = key => document.getElementById('feedback-' + key);
  const dialog = part('dialog'), close = part('close'), confirm = part('confirm'), list = part('list');
  const status = text => { part('status').textContent = text; };
  const owners = new Set(classes.filter(c => roster.some(p => p.classID === String(c.classID))).map(c => c.ownerID));
  async function load() {
    if (String(await request('getSessionUser', [])) !== String(account)) throw new Error('De aangemelde leerkracht is gewijzigd.');
    for (const owner of owners) {
      const init = await request('init', [[course.courseID], [owner], account, path, 0, 0]);
      if (!init.reports?.some(r => String(r.id) === reportID && Number(r.open) === 1))
        throw new Error('Dit rapport is gesloten of niet beschikbaar voor alle geselecteerde klassen.');
    }
    const data = await request('getReportsResults', [path, [course.courseID], reportID, account]);
    return commentPlan(exam, roster, template, reportID, data);
  }
  part('scope').textContent = wholeGroup
    ? 'De standaardtekst geldt voor de hele groep. Alle geldige teksten zijn aangevinkt, ook als ze bestaand vakcommentaar vervangen. Vink leerlingen uit om hun tekst te behouden.'
    : 'De aangevinkte teksten komen op het rapport van de leerlingen. Vink een bestaande tekst alleen aan als je die wilt vervangen.';
  part('context').textContent = [new URL(school.school).hostname, course.direction, course.course, report.name,
    [...new Set(roster.map(p => p.className))].join(', '), exam.name, template.name].join(' · ');
  list.replaceChildren();
  confirm.disabled = close.disabled = false;
  confirm.textContent = 'Vakcommentaar opslaan';
  confirm.hidden = true;
  close.textContent = 'Annuleren';
  close.onclick = () => dialog.close();
  dialog.oncancel = event => { if (close.disabled) event.preventDefault(); };
  const cleanup = () => {
    list.replaceChildren();
    confirm.onclick = null;
    dialog.onclose = null;
  };
  dialog.onclose = cleanup;
  const current = () => dialog.open && dialog.onclose === cleanup;
  status('Rapport controleren…');
  dialog.showModal();
  let plan;
  try { plan = await load(); }
  catch (error) { if (current()) status(error.message); return; }
  if (!current()) return;
  const checked = () => plan.filter(item => item.box.checked && !item.skip);
  const update = () => {
    const items = checked();
    confirm.disabled = !items.length;
    const replacements = items.filter(i => i.existing).length;
    confirm.textContent = replacements ? `Opslaan en ${replacements} bestaande tekst(en) vervangen` : 'Vakcommentaar opslaan';
    status(`${items.length} van ${plan.length} geselecteerd. Bestaande teksten vervangen: ${replacements}.`);
  };
  for (const item of plan) {
    const row = document.createElement('label'), box = document.createElement('input');
    const content = document.createElement('span'), title = document.createElement('strong');
    item.box = box;
    box.type = 'checkbox';
    box.disabled = !!item.skip;
    box.checked = !item.skip && (wholeGroup || !item.existing);
    box.onchange = update;
    title.textContent = item.pupil.label + (item.skip ? ' · ' + item.skip : item.existing ? ' · Bestaande tekst vervangen' : '');
    content.append(title, item.text);
    row.append(box, content);
    list.append(row);
  }
  update();
  confirm.hidden = false;
  confirm.onclick = async () => {
    const items = checked();
    if (!items.length || close.disabled) return;
    confirm.hidden = close.disabled = true;
    plan.forEach(item => { item.box.disabled = true; });
    let saved = 0;
    status('Rapport opnieuw controleren…');
    try {
      await navigator.locks.request('smartteacher-push-' + school.school, async () => {
        const fresh = await load();
        for (const item of items) {
          const now = fresh.find(entry => entry.pupil.id === item.pupil.id);
          if (!now || now.skip || now.value !== item.value || now.text !== item.text)
            throw new Error('De rapportvelden zijn gewijzigd. Controleer het overzicht opnieuw.');
        }
        for (const item of items) {
          const result = await request('saveType', ['info', course.courseID + '_info', item.pupil.id,
            item.text, ['1', reportID], path]);
          if (Number(result?.savedState) !== 1) throw new Error('Smartschool bevestigde de tekst niet.');
          status(`${++saved} van ${items.length} opgeslagen.`);
        }
      });
      status(`Vakcommentaar opgeslagen voor ${saved} van ${items.length} leerlingen.`);
    } catch (error) {
      status(`Gestopt. ${error.message} ${saved} van ${items.length} bevestigd. Controleer het rapport in Smartschool.`);
    } finally {
      close.disabled = false;
      close.textContent = 'Sluiten';
      close.focus();
    }
  };
}

const small = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen',
  'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const tens = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
function dutchNumber(n) {
  if (n < 20) return small[n];
  if (n < 100) {
    const unit = n % 10;
    const prefix = unit ? small[unit] + ([2, 3].includes(unit) ? 'ën' : 'en') : '';
    return prefix + tens[Math.floor(n / 10)];
  }
  if (n >= 1000000) return String(n);
  const base = n < 1000 ? 100 : 1000;
  const factor = Math.floor(n / base);
  return (factor === 1 ? '' : dutchNumber(factor)) + (base === 100 ? 'honderd' : 'duizend') +
    (n % base ? ' ' + dutchNumber(n % base) : '');
}
function spokenScore(value) {
  const [whole, fraction] = value.split(/[.,]/);
  return dutchNumber(Number(whole)) + (fraction ? ' komma ' + [...fraction].map(d => small[d]).join(' ') : '');
}
export function readingText(text) {
  // Only rewrite score pairs; leave dates and other slashes intact.
  return text.replace(/(?<![\d/])(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)(?![\d/])/g,
    (_, score, max) => `${spokenScore(score)} op ${spokenScore(max)}`);
}

function initReader(exam, pupils, startIndex) {
  const reader = document.getElementById('reader');
  const part = key => document.getElementById('reader-' + key);
  const speech = window.speechSynthesis;
  let index, current, finished;
  function stop() {
    if (!current) return;
    current = null;
    speech.cancel();
    if (speech.paused) speech.resume();
  }
  function controls(message, playing = false, available = true) {
    part('status').textContent = message;
    const play = part('play');
    play.disabled = !available;
    play.dataset.playing = String(playing);
    play.querySelector('span').textContent = playing ? 'Pauzeren' : 'Afspelen';
    play.querySelector('path').setAttribute('d', playing ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 4v16l14-8z');
  }
  function showStudent() {
    finished = false;
    const roster = pupils(), pupil = roster[index];
    const template = selectedComment(exam().comments);
    const result = template && previewComment(exam(), pupil, template);
    part('progress').textContent = `LEERLING ${index + 1} VAN ${roster.length}`;
    part('student').textContent = pupil.label;
    part('student').focus();
    part('template').textContent = template?.name ?? '';
    part('text').textContent = result?.text || 'Geen vakcommentaar gekozen.';
    part('text').scrollTop = 0;
    part('previous').disabled = index === 0;
    part('next').disabled = index === roster.length - 1;
    if (!result?.text.trim()) return controls('Geen opgeslagen tekst voor deze leerling.', false, false);
    if (result.incomplete) return controls('Niet voorgelezen omdat een veld of score ontbreekt.', false, false);
    if (!speech || !window.SpeechSynthesisUtterance) return controls('Deze browser ondersteunt voorlezen niet.', false, false);
    controls('Gepauzeerd. Kies Afspelen om te starten.');
  }
  part('play').onclick = () => {
    if (part('play').dataset.playing === 'true') {
      speech.pause();
      controls('Gepauzeerd. Kies Afspelen om verder te gaan.');
      return;
    }
    finished = false;
    part('student').focus({ preventScroll: true });
    controls('Bezig met voorlezen…', true);
    if (current) {
      speech.resume();
      return;
    }
    const voices = speech.getVoices().filter(v => v.localService && /^nl\b/i.test(v.lang));
    const voice = voices.find(v => v.lang.toLowerCase() === 'nl-be') ?? voices[0];
    if (!voice) {
      controls('Geen lokale Nederlandse stem beschikbaar. Installeer een Nederlandse stem in je besturingssysteem en probeer opnieuw.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(readingText(part('text').textContent));
    utterance.lang = voice.lang;
    utterance.voice = voice;
    current = utterance;
    function finish(message, completed = false) {
      if (current !== utterance) return;
      current = null;
      finished = completed;
      controls(message);
    }
    utterance.onend = () => finish(part('next').disabled ? 'Voorgelezen. Einde van de lijst.' :
      'Voorgelezen. Druk op Enter om de volgende leerling voor te lezen.', true);
    utterance.onerror = () => finish('Voorlezen mislukt. Controleer de spraakinstellingen van je browser.');
    try { speech.speak(utterance); } catch { utterance.onerror(); }
  };
  document.getElementById('comment-read').onclick = () => {
    index = startIndex();
    reader.showModal();
    showStudent();
  };
  part('close').onclick = () => reader.close();
  reader.oncancel = stop;
  reader.onclose = stop;
  function move(delta) {
    if (!pupils()[index + delta]) return;
    stop();
    index += delta;
    showStudent();
  }
  part('previous').onclick = () => move(-1);
  part('next').onclick = () => move(1);
  reader.onkeydown = event => {
    if (event.key !== 'Enter' || event.isComposing || event.target.closest('button')) return;
    event.preventDefault();
    if (event.repeat || current) return;
    if (index === pupils().length - 1) reader.close();
    else {
      const continueReading = finished;
      move(1);
      if (continueReading) part('play').click();
    }
  };
}
