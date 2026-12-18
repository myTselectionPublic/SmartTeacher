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

export function initComments({ exam, pupils, persist }) {
  const el = key => document.getElementById('comment-' + key);
  const dialog = el('dialog'), body = el('body'), name = el('name');
  let data, roster, fields, editing, dirty;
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
  document.getElementById('comments').onclick = () => {
    data = structuredClone(exam().comments ?? { templates: [], defaultId: '', choices: {} });
    roster = pupils();
    fields = commentFields(exam());
    el('field').replaceChildren(...fields.map(f => new Option(f.token.slice(2, -2), f.token)));
    el('student').replaceChildren(...roster.map(s => new Option(s.label, s.id)));
    edit(selected() ?? data.templates[0]);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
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
  initReader(exam, () => roster, () => el('student').selectedIndex);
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
