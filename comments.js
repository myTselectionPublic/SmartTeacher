import { uid, commentFields, previewComment } from './core.js';

export function initComments({ exam, pupils, persist }) {
  const el = key => document.getElementById('comment-' + key);
  const dialog = el('dialog'), body = el('body'), name = el('name');
  let data, roster, fields, editing, dirty;
  const student = () => roster.find(s => s.id === el('student').value);
  const find = id => data.templates.find(t => t.id === id);
  const selected = () => find(data.choices[student().id]) ?? find(data.defaultId);
  const status = text => { el('status').textContent = text; };
  const discard = () => !dirty || confirm('Niet-opgeslagen wijzigingen aan de tekst verwerpen?');
  function options(key, label, value) {
    const select = el(key);
    select.replaceChildren(new Option(label, ''), ...data.templates.map(t => new Option(t.name, t.id)));
    select.value = value || '';
  }
  function refreshChoices() {
    options('default', 'Geen standaard', data.defaultId);
    options('choice', 'Standaard: ' + (find(data.defaultId)?.name ?? 'geen'), data.choices[student().id]);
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
    refreshChoices();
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
  el('insert').onclick = () => {
    body.setRangeText(el('field').value, body.selectionStart, body.selectionEnd, 'end');
    body.focus();
    dirty = true;
    preview();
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
    if (!editing || !confirm(`“${editing.name}” verwijderen? Leerlingen met deze keuze volgen daarna de standaard.`)) return;
    data.templates = data.templates.filter(t => t !== editing);
    if (data.defaultId === editing.id) data.defaultId = '';
    for (const [id, value] of Object.entries(data.choices)) if (value === editing.id) delete data.choices[id];
    save();
    edit(selected() ?? data.templates[0]);
  };
  el('student').onchange = () => {
    refreshChoices();
    if (dirty) preview();
    else edit(selected() ?? editing);
  };
  for (const key of ['default', 'choice']) el(key).onchange = () => {
    if (!discard()) return refreshChoices();
    const id = el(key).value;
    if (key === 'default') data.defaultId = id;
    else if (id) data.choices[student().id] = id;
    else delete data.choices[student().id];
    save();
    edit(selected());
  };
  el('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(el('output').textContent);
      status('Gekopieerd. Plak de tekst in Smartschool.');
    } catch { status('Selecteer de voorbeeldtekst en kopieer met Ctrl+C.'); }
  };
}
