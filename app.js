import { roundedAverage } from './core.js';
import { KEY_SCORES, uid, fmt, sectionCategories, navigationOptions, studentsFromInit, reportOptions, newExam, examFromEvaluations, questions, scoringItems, recordMistakes, removeMistake, sectionTotals, categoryTotals, examTotals, classStats, setScore, validateExam, csvExport } from './core.js';

import { initComments } from './comments.js';
import { smartschoolRpc } from './bridge.js';
import { boxPlotStats, isCompletedScore } from './core.js';
import { evaluationPlan, sendEvaluations } from './core.js';
import { classWorkbook, commentWorkbook, councilWorkbook } from './excel.js';
import { councilPdf } from './pdf.js';
const $ = id => document.getElementById(id);
const session = globalThis.chrome?.storage?.session;
if (session) {
  const favicon = document.querySelector('link[rel="icon"]') ?? document.createElement('link');
  favicon.rel = 'icon';
  favicon.type = 'image/png';
  document.head.append(favicon);
  session.onChanged.addListener(({ favicon: change }) => {
    if (change?.newValue) { favicon.href = change.newValue; favicon.dataset.sessionUpdated = 'true'; }
  });
  session.get('favicon').then(saved => {
    if (saved.favicon && !favicon.dataset.sessionUpdated) favicon.href = saved.favicon;
  });
}
const params = new URLSearchParams(location.search);
let source = Number(params.get('source')), teacher, origin, workyear, options = [], chosen, reports = [], students = [];
let db = { exams: [], selected: null }, contextKey, studentId, questionIndex = 0, history = [], draft, demo = false, busy = false, saveChain = Promise.resolve(), saveRevision = 0;
const exam = () => db.exams.find(e => e.id === db.selected);
const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const selectedReport = () => reports.find(r => r.id === $('report').value);
const allClasses = { id: 'all', name: 'Alle' };
let roster = [], courseClasses = [], legacyKeys = [];
const classOrder = new Intl.Collator('nl-BE', { numeric: true, sensitivity: 'base' });
const directionOptions = () => options.filter(o => `${o.modelID}:${o.groupID}` === $('direction').value);
const classLabel = () => $('class').value === 'all' ? chosen.direction : $('class').selectedOptions[0].textContent;
const studentLabel = s => $('class').value === 'all' && courseClasses.length > 1 ? `${s.className} · ${s.name}` : s.name;
function dismiss(id) {
  const toast = $(id);
  if (!toast) return;
  clearTimeout(toast.timer);
  toast.remove();
}
function notice(text, error = false, id = 'notice') {
  dismiss(id);
  const toast = document.createElement('div');
  toast.id = id;
  toast.className = 'toast' + (error === 'warning' ? ' warning' : error ? ' error' : '');
  const message = document.createElement('span');
  message.setAttribute('role', error ? 'alert' : 'status');
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', 'Melding sluiten');
  close.textContent = '×';
  close.onclick = () => dismiss(id);
  toast.append(message, close);
  $('toasts').append(toast);
  message.textContent = text;
  if (!error) toast.timer = setTimeout(() => dismiss(id), text.length > 90 ? 6000 : 3000);
}
function select(id, items, selected) {
  $(id).replaceChildren(...items.map(item => new Option(item.name, item.id)));
  if (selected && items.some(i => i.id === selected)) $(id).value = selected;
  $(id).disabled = busy || !items.length;
}
function refreshDisabled() {
  for (const id of ['direction', 'class', 'course', 'report']) $(id).disabled = busy || !$(id).options.length || !options.length;
  $('connect').disabled = busy;
  $('council-refresh').disabled = busy;
  $('council-export').disabled = busy || !councilClasses.some(entry => entry.table);
  $('new-exam').disabled = busy || !contextKey;
  $('show-class').hidden = !contextKey || !students.length || (demo && !exam());
  $('load-evaluations').hidden = demo;
  $('load-evaluations').disabled = busy || !contextKey;
  $('comments').disabled = busy || !exam();
  $('push').hidden = demo || !exam();
  $('push').disabled = busy || !contextKey || !students.length;
  for (const id of ['edit-exam', 'delete-exam', 'export', 'exam-select']) $(id).disabled = busy || !exam();
  $('open-import').disabled = $('import').disabled = busy || !contextKey;
}
async function run(fn) {
  if (busy) return;
  busy = true; refreshDisabled();
  try { await fn(); } catch (error) { notice(error.message, true); }
  finally { busy = false; refreshDisabled(); }
}
function setConnected(connected) {
  const button = $('connect');
  button.classList.toggle('primary', connected);
  button.querySelector('span').textContent = connected ? 'Verbonden' : 'Verbinden';
  button.title = connected ? 'Verbinding met Smartschool vernieuwen' : 'Verbinden met Smartschool';
  $('connection').textContent = connected ? `${new URL(origin).hostname} · verbonden` : 'Niet verbonden';
}
const skoreAccessHint = 'Meld je in Smartschool aan met een leerkrachtaccount dat toegang heeft tot het Skore puntenboek. Open het puntenboek en klik opnieuw op Verbinden.';
async function rpc(method, args = [], expectedOrigin) {
  try {
    if (!globalThis.chrome?.runtime?.sendMessage) throw new Error('Installeer de extensie in Chrome om met Smartschool te verbinden.');
    // An unpacked extension can still have an older worker that predates the council methods.
    let result;
    if (method === 'councilReports' || method === 'councilDetail') {
      const [frame] = await chrome.scripting.executeScript({
        target: { tabId: source }, world: 'MAIN', func: smartschoolRpc,
        args: [method, args, teacher, expectedOrigin]
      });
      result = frame?.result;
    } else {
      result = await chrome.runtime.sendMessage({ type: 'rpc', tabId: source, method, params: args,
        teacher: method === 'getSessionUser' ? null : teacher, expectedOrigin });
    }
    if (!result?.ok) throw new Error(result?.error || 'Geen verbinding met Smartschool.');
    origin = result.origin;
    return result.result;
  } catch (error) {
    if (method === 'councilReports' || method === 'councilDetail') {
      if (/failed to fetch|HTTP (401|403)|sessie|weigerde de aanvraag/i.test(error.message))
        throw new Error('Kan het rapport niet laden. Controleer je verbinding en je toegang tot Skore klassenraad voor deze klas.');
      throw error;
    }
    setConnected(false);
    if (['getSessionUser', 'getNavigation', 'init'].includes(method)) {
      if (/failed to fetch/i.test(error.message))
        throw new Error(`Kan geen verbinding maken met Smartschool. Controleer je internetverbinding. ${skoreAccessHint}`);
      if (/HTTP (401|403)\b|sessie|weigerde de aanvraag/i.test(error.message))
        throw new Error(`${error.message} ${skoreAccessHint}`);
    }
    throw error;
  }
}
async function read(key) {
  if (demo) return JSON.parse(localStorage.getItem(key) || 'null');
  return (await chrome.storage.local.get(key))[key];
}
function persist() {
  const key = contextKey, snapshot = structuredClone(db), isDemo = demo, revision = ++saveRevision;
  $('save-status').textContent = 'Opslaan…';
  saveChain = saveChain.catch(() => {}).then(async () => {
    if (isDemo) localStorage.setItem(key, JSON.stringify(snapshot));
    else await chrome.storage.local.set({ [key]: snapshot });
    if (revision === saveRevision) {
      $('save-status').textContent = '✓ Lokaal opgeslagen';
      dismiss('save-error');
    }
  }).catch(() => {
    $('save-status').textContent = 'Opslaan mislukt';
    notice('Opslaan op deze computer is mislukt. Maak nu een back-up voordat je dit venster sluit.', true, 'save-error');
  });
}
function invalidateContext() {
  councilClasses = [];
  $('council-results').replaceChildren();
  contextKey = null; students = []; db = { exams: [], selected: null }; history = []; studentId = null; render();
}
async function connect() {
  teacher = null;
  setConnected(false);
  if (globalThis.chrome?.tabs?.query) {
    const tabs = await chrome.tabs.query({ url: chrome.runtime.getManifest().host_permissions });
    const tab = tabs.find(t => t.id === source) ?? tabs.sort((a,b) => b.lastAccessed - a.lastAccessed)[0];
    if (!tab) throw new Error('Geen toegankelijke Smartschool-tab gevonden. Open je schoolsite in dit Chrome-profiel en controleer de sitetoegang van de extensie.');
    source = tab.id;
  }
  demo = false; options = []; reports = [];
  for (const id of ['direction', 'class', 'course', 'report']) select(id, []);
  invalidateContext();
  $('connection').textContent = 'Verbinden…';
  teacher = await rpc('getSessionUser');
  if (!(Number(teacher) > 0)) {
    $('connection').textContent = 'Niet verbonden';
    throw new Error(skoreAccessHint);
  }
  const nav = await rpc('getNavigation', [teacher, 0]);
  options = navigationOptions(nav); workyear = nav.currentWorkyear;
  if (!options.length) {
    $('connection').textContent = 'Niet verbonden';
    throw new Error(`Geen puntenboeken gevonden voor deze gebruiker. ${skoreAccessHint}`);
  }
  setConnected(true);
  const directions = [...new Map(options.map(o => [`${o.modelID}:${o.groupID}`, { id: `${o.modelID}:${o.groupID}`, name: `${o.year} / ${o.direction}` }])).values()];
  select('direction', directions);
  await loadDirection();
}
async function loadDirection() {
  const classes = new Map(directionOptions().map(o => [String(o.classID), { id: String(o.classID), name: o.className }]));
  select('class', [allClasses, ...[...classes.values()].sort((a, b) => classOrder.compare(a.name, b.name))]);
  await loadClass(true);
}
function filterRoster() {
  const id = $('class').value;
  students = id === 'all' ? roster : roster.filter(s => s.classID === id);
  $('search').value = '';
  history = [];
  if (!students.some(s => s.id === studentId)) {
    studentId = students[0]?.id;
    questionIndex = 0;
  }
}
async function loadClass(reset = false) {
  const choices = directionOptions().filter(o => $('class').value === 'all' || String(o.classID) === $('class').value);
  const courses = new Map(choices.map(o => [String(o.courseID), { id: String(o.courseID), name: o.course }]));
  select('course', [...courses.values(), { id: 'all', name: 'Alle' }], reset ? undefined : $('course').value);
  if (!reset && contextKey && chosen && String(chosen.courseID) === $('course').value) {
    filterRoster();
    render();
    return;
  }
  await loadCourse();
}
async function loadCourse() {
  if ($('course').value === 'all') return loadCouncil();
  courseClasses = directionOptions().filter(o => String(o.courseID) === $('course').value)
    .sort((a, b) => classOrder.compare(a.className, b.className));
  chosen = courseClasses[0];
  invalidateContext(); select('report', []);
  if (!chosen) return;
  notice('Leerlingen en rapporten laden…');
  const byOwner = new Map(), pupils = new Map();
  for (const entry of courseClasses) {
    if (!byOwner.has(entry.ownerID)) {
      const result = await rpc('init', [[entry.courseID], [entry.ownerID], teacher, [entry.modelID, entry.groupID], 0, 0]);
      byOwner.set(entry.ownerID, result);
    }
    for (const pupil of studentsFromInit(byOwner.get(entry.ownerID), entry.classID)) {
      pupils.set(pupil.id, { ...pupil, classID: String(entry.classID), className: entry.className });
    }
  }
  roster = [...pupils.values()];
  filterRoster();
  reports = [...new Map([...byOwner.values()].flatMap(reportOptions).map(r => [r.id, r])).values()];
  select('report', reports);
  await loadReport();
}
async function readReportStore(entries, reportID) {
  const course = entries[0];
  const keyFor = classID => ['examenteller-v1', origin, teacher, workyear, course.modelID, course.groupID, classID, course.courseID, reportID].join('|');
  const key = keyFor(demo ? course.classID : 'all');
  const classes = new Map(entries.map(o => [keyFor(o.classID), o.className]));
  await saveChain;
  let stored = await read(key);
  let migrate = false;
  if (!stored && !demo) {
    // Keep independently edited class exams separate, even when their names match.
    const previous = [];
    for (const [oldKey, name] of classes) {
      const old = await read(oldKey);
      if (old) previous.push({ old, name });
    }
    if (previous.length) {
      stored = { exams: [], selected: previous[0].old.selected };
      for (const { old, name } of previous) {
        for (const e of old.exams) {
          if (previous.length > 1) e.name += ` (${name})`;
          if (stored.exams.some(other => other.id === e.id)) e.id = uid();
          stored.exams.push(e);
        }
      }
      migrate = true;
    }
  }
  if (stored) {
    if (!Array.isArray(stored.exams)) throw new Error('De opgeslagen examens zijn niet leesbaar. Importeer een back-up.');
    migrate ||= stored.exams.some(e => !e.categories || questions(e).some(q => 'label' in q));
    stored.exams.forEach(validateExam);
  }
  return { key, stored, migrate, oldKeys: [...classes.keys()] };
}
async function loadReport() {
  if ($('course').value === 'all') return councilClasses.some(c => c.error) ? loadCouncil() : loadCouncilResults();
  const report = selectedReport(); contextKey = null; history = []; db = { exams: [], selected: null }; render();
  if (!report) { notice('Dit puntenboek bevat geen rapporten of periodes.', true); return; }
  const { key, stored, migrate, oldKeys } = await readReportStore(courseClasses, report.id);
  legacyKeys = oldKeys;
  if (stored) db = stored;
  contextKey = key;
  if (migrate) persist();
  if (demo && !stored) {
    const e = newExam();
    e.name = 'Examen Latijn · december';
    e.categories = ['Taal', 'Cultuur', 'Lectuur'];
    e.sections = ['Taal', 'Lectuur', 'Cultuur'].map(name => ({ id: uid(), name, questions: Array.from({ length: 4 }, () => ({ id: uid(), max: 3, category: name })) }));
    db = { exams: [e], selected: e.id };
    persist();
  }
  if (!exam()) db.selected = db.exams[0]?.id ?? null;
  studentId = students[0]?.id; questionIndex = 0;
  render();
  notice(demo ? 'Voorbeeldmodus · fictieve leerlingen. Je wijzigingen blijven apart van je Smartschool-gegevens.' : `${students.length} leerlingen geladen. Scores worden lokaal bewaard. Gebruik CSV voor je totalen; er worden geen punten naar Smartschool geschreven.`);
}
let viewingClass = false;
let councilClasses = [];
let councilView = 'table';
const councilMode = () => !demo && $('course').value === 'all';
// Horizontal overflow makes native sticky headers follow the table scroller instead of the page.
// Move the original two rows together, stopping at the bottom of their own class.
function pinCouncilHeaders() {
  if ($('council').hidden || councilView !== 'table') return;
  for (const table of $('council-results').querySelectorAll('table')) {
    const { top, height } = table.getBoundingClientRect();
    const head = table.tHead;
    const offset = Math.max(0, Math.min(-top, height - head.getBoundingClientRect().height));
    head.style.transform = offset ? `translateY(${offset}px)` : '';
  }
}
window.addEventListener('scroll', pinCouncilHeaders, { passive: true });
window.addEventListener('resize', pinCouncilHeaders);
new ResizeObserver(pinCouncilHeaders).observe($('council-results'));
async function loadCouncil() {
  const previous = $('report').value;
  const knownReports = reports.filter(r => r.id.startsWith('report:'));
  dismiss('notice');
  invalidateContext();
  select('report', knownReports, previous);
  $('council-status').textContent = 'Rapporten uit Skore klassenraad laden…';
  const entries = directionOptions().filter(o => $('class').value === 'all' || String(o.classID) === $('class').value);
  const unique = new Map(entries.map(o => [String(o.classID), o.className]));
  courseClasses = entries;
  const available = new Map();
  for (const [classID, className] of [...unique].sort((a, b) => classOrder.compare(a[1], b[1]))) {
    try {
      const data = await rpc('councilReports', [classID], origin);
      councilClasses.push({ classID, className, ...data });
      for (const report of data.reports) {
        const id = 'report:' + report.id;
        available.set(id, { id, name: report.name, rpcId: report.id });
      }
    } catch (error) {
      councilClasses.push({ classID, className, error: error.message });
    }
  }
  if (councilClasses.some(c => c.error)) {
    for (const r of knownReports) if (!available.has(r.id)) available.set(r.id, r);
  }
  reports = [...available.values()];
  select('report', reports, previous);
  await loadCouncilResults();
}
async function loadCouncilResults() {
  const report = selectedReport(), results = $('council-results');
  results.replaceChildren();
  $('council-status').textContent = 'Resultaten uit Skore klassenraad laden…';
  students = [];
  $('search').value = '';
  renderStudents();
  for (const entry of councilClasses) {
    delete entry.updateView;
    delete entry.table;
    const { classID, className, lvsID } = entry;
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.textContent = className;
    section.append(heading);
    results.append(section);
    try {
      if (entry.error) throw new Error(entry.error);
      const target = entry.reports.find(r => r.id === report?.rpcId);
      if (!target) throw new Error('Geen rapport beschikbaar voor deze klas.');
      const data = await rpc('councilDetail', [classID, lvsID, target.id, target.kind, target.flag], origin);
      if (!data.pupils.length) throw new Error('Geen leerlingen gevonden in dit rapport.');
      const chartRows = councilScores(data, classID);
      data.summaries = ['Gemiddelde', 'Mediaan'].map((name, i) => {
        const scores = data.summaries.find(row => row.name === name)?.scores ?? {};
        data.columns.forEach(({ key }, index) => {
          if (scores[key]?.text) {
            if (!i) scores[key].text = scores[key].text.replace(/^(\d+(?:[.,]\d+)?)(\s*%?)$/, (_, n, suffix) =>
              fmt(roundedAverage(Number(n.replace(',', '.')))) + suffix);
            return;
          }
          const stats = classStats(chartRows.map(row => row.scores[index]));
          const value = i ? stats.median : roundedAverage(stats.average);
          scores[key] = { text: value == null ? '—' : fmt(value) };
        });
        return { name, scores };
      });
      for (const pupil of data.pupils) {
        students.push({ id: `pupil_${pupil.uid}_${classID}`, name: pupil.name, classID, className });
      }
      const toolbar = document.createElement('div'), content = document.createElement('div');
      const filter = document.createElement('button');
      filter.className = 'filter-council';
      filter.setAttribute('aria-haspopup', 'dialog');
      filter.setAttribute('aria-controls', 'council-filter');
      toolbar.className = 'class-heading';
      toolbar.append(heading, filter);
      section.append(toolbar, content);
      function showColumns(columns) {
        const previous = content.querySelector('.council-chart select')?.selectedOptions[0];
        content.replaceChildren();
        filter.textContent = 'Vakken en categorieën' + (columns.length === data.columns.length ? '' : ` (${columns.length}/${data.columns.length})`);
        filter.classList.toggle('primary', columns.length !== data.columns.length);
        const groups = [];
        for (const column of columns) {
          if (groups.at(-1)?.course !== column.course) groups.push({ ...column, span: 0 });
          groups.at(-1).span++;
        }
        const cells = row => columns.map(({ key, course }, index) => {
          const value = row.scores[key];
          const start = course !== columns[index - 1]?.course;
          return `<td class="${start ? 'subject-start' : ''}${value?.low ? ' below-half' : ''}">${escape(value?.text || '—')}</td>`;
        }).join('');
        const rows = data.pupils.map(pupil => {
          const id = `pupil_${pupil.uid}_${classID}`;
          return `<tr id="council-${escape(id)}"><th scope="row"><span>${escape(pupil.name)}</span></th>${cells(pupil)}</tr>`;
        });
        content.insertAdjacentHTML('beforeend', `<div class="class-scroll wide" tabindex="0">
          <table aria-label="${escape(className + ' · ' + report.name)}">
            <thead><tr><th rowspan="2">Leerling</th>${groups.map(g => `<th scope="colgroup" colspan="${g.span}">${escape(g.title)}</th>`).join('')}</tr>
            <tr>${columns.map(c => `<th scope="col">${escape(c.name)}</th>`).join('')}</tr></thead>
            <tbody>${rows.join('')}</tbody>
            <tfoot>${data.summaries.map(row => `<tr><th scope="row">${escape(row.name)}</th>${cells(row)}</tr>`).join('')}</tfoot>
          </table></div>`);
        entry.table = { ...data, columns, groups, className };
        const visibleScores = columns === data.columns ? chartRows : councilScores(entry.table, classID);
        entry.updateView = councilChart(content, entry.table, visibleScores, previous);
        entry.updateView();
      }
      filter.onclick = () => chooseCouncilColumns(data.columns, entry.table, showColumns);
      showColumns(data.columns);
    } catch (error) {
      const warning = document.createElement('p');
      warning.textContent = error.message;
      section.append(warning);
    }
  }
  if (students.length) setConnected(true);
  renderStudents();
  $('council-status').textContent = ['Skore klassenraad', report?.name, students.length + ' leerlingen', 'Alleen lezen'].filter(Boolean).join(' · ');
  pinCouncilHeaders();
}
$('council-refresh').onclick = () => run(loadCouncil);
function councilType(name) {
  return name.replace(/\s+tot\.?$/i, '').trim();
}
function chooseCouncilColumns(columns, table, apply) {
  const dialog = $('council-filter'), subjects = $('filter-subjects'), types = $('filter-types');
  $('filter-title').textContent = 'Vakken en categorieën · ' + table.className;
  const selected = new Set(table.columns);
  const groups = new Map(), categories = new Map(), checks = [];
  function group(map, key, column) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(column);
  }
  for (const column of columns) {
    group(groups, column.course, column);
    group(categories, councilType(column.name), column);
  }
  function update() {
    for (const { input, items } of checks) {
      const count = items.filter(column => selected.has(column)).length;
      input.checked = count === items.length;
      input.indeterminate = count > 0 && count < items.length;
    }
    $('filter-count').textContent = selected.size ? `${selected.size} van ${columns.length} kolommen` : 'Selecteer minstens één kolom.';
    $('filter-apply').disabled = !selected.size;
  }
  function toggle(items, on) {
    for (const item of items) {
      if (on) selected.add(item);
      else selected.delete(item);
    }
    update();
  }
  function checkbox(parent, text, items) {
    const label = document.createElement('label'), input = document.createElement('input');
    input.type = 'checkbox';
    input.onchange = () => toggle(items, input.checked);
    checks.push({ input, items });
    label.append(input, text);
    parent.append(label);
  }
  for (const [type, items] of categories) {
    if (!type || new Set(items.map(item => item.course)).size < 2) continue;
    if (!types.childElementCount) types.append('Voor alle vakken');
    checkbox(types, type, items);
  }
  for (const items of groups.values()) {
    const row = document.createElement('div'), options = document.createElement('div');
    row.className = 'filter-subject';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', items[0].title);
    checkbox(row, items[0].title, items);
    options.className = 'filter-options';
    items.forEach((column, i) => checkbox(options, column.name || 'Kolom ' + (i + 1), [column]));
    row.append(options);
    subjects.append(row);
  }
  $('filter-all').onclick = () => toggle(columns, true);
  $('filter-none').onclick = () => toggle(columns, false);
  dialog.returnValue = '';
  dialog.onclose = () => {
    types.replaceChildren();
    subjects.replaceChildren();
    $('filter-all').onclick = $('filter-none').onclick = dialog.onclose = null;
    if (dialog.returnValue === 'apply' && selected.size) {
      apply(columns.filter(column => selected.has(column)));
      pinCouncilHeaders();
    }
  };
  update();
  dialog.showModal();
  subjects.scrollTop = 0;
}
const councilDialog = $('council-export-dialog');
$('council-export').onclick = () => {
  const loaded = councilClasses.filter(c => c.table).map(c => c.className);
  const missing = councilClasses.filter(c => !c.table).map(c => c.className);
  $('council-export-scope').textContent = selectedReport().name + ' · ' + loaded.join(', ') +
    (missing.length ? '. Geen gegevens voor ' + missing.join(', ') + '.' : '');
  councilDialog.returnValue = '';
  councilDialog.showModal();
};
councilDialog.onclose = () => {
  const format = councilDialog.returnValue;
  if (!['excel', 'pdf'].includes(format)) return;
  run(async () => {
    const tables = councilClasses.map(c => c.table).filter(Boolean);
    const report = selectedReport().name;
    const file = 'Klasoverzicht-' + report + '-' + (tables.length === 1 ? tables[0].className : 'Alle-klassen');
    if (format === 'excel') download(file + '.xlsx', councilWorkbook(tables, report),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    else download(file + '.pdf', await councilPdf(tables, report), 'application/pdf');
  });
};
const sidebar = $('student-sidebar');
const sidebarToggles = [...document.querySelectorAll('.class-title-row:has(> h1)')].map(row => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sidebar-toggle with-icon';
  button.setAttribute('aria-controls', sidebar.id);
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="18" rx="2"/><path d="M9 3v18m8-13-4 4 4 4"/></svg>';
  button.onclick = () => setSidebarVisible(sidebar.hidden);
  row.prepend(button);
  return button;
});
function setSidebarVisible(visible) {
  sidebar.hidden = !visible;
  for (const button of sidebarToggles) {
    button.setAttribute('aria-expanded', String(visible));
    button.title = visible ? 'Leerlingenlijst inklappen' : 'Leerlingenlijst uitklappen';
    button.setAttribute('aria-label', button.title);
  }
}
setSidebarVisible(true);
function selectStudent(id) {
  viewingClass = false;
  studentId = id; questionIndex = 0;
  const qs = scoringItems(exam()), scores = exam().scores[id] ?? {};
  const first = qs.findIndex(q => q.mode === 'mistakes' ? !scores[q.id]?.done : !Object.hasOwn(scores, q.id));
  if (first >= 0) questionIndex = first;
  render();
  focusMistakes();
}
function focusMistakes() {
  document.querySelector('.question.mistakes.active')?.focus({ preventScroll: true });
}
function progressUnit() {
  return exam()?.sections.some(s => s.mode === 'mistakes') ? 'scores' : 'vragen';
}
function renderStudents() {
  $('student-count').textContent = students.length;
  const search = $('search').value.toLocaleLowerCase();
  const grouped = $('class').value === 'all';
  const items = exam() ? scoringItems(exam()) : [];
  $('students').innerHTML = students.filter(s => studentLabel(s).toLocaleLowerCase().includes(search)).map((s, i, visible) => {
    const heading = grouped && (!i || visible[i - 1].classID !== s.classID)
      ? `<h3 class="student-class">${escape(s.className)}</h3>` : '';
    if (councilMode()) return `${heading}<button class="student" data-student="${escape(s.id)}">${escape(s.name)}</button>`;
    const scores = exam()?.scores[s.id] ?? {};
    const t = { count: items.length, answered: items.filter(item =>
      item.mode === 'mistakes' ? scores[item.id]?.done : Object.hasOwn(scores, item.id)).length };
    const complete = t.count > 0 && t.answered === t.count;
    const active = !viewingClass && studentId === s.id;
    return `${heading}<button class="student ${active ? 'active' : ''}" data-student="${escape(s.id)}" aria-pressed="${active}"><span class="avatar">${escape(s.name.replace(/^\d+\.\s*/, '').split(/[ ,]+/).filter(Boolean).slice(0, 2).map(p => p[0]).join(''))}</span><span class="student-text"><strong>${escape(s.name)}</strong><small>${t.answered} / ${t.count} ${progressUnit()}</small></span>${complete ? '<span class="complete-dot" aria-label="Volledig">✓</span>' : ''}</button>`;
  }).join('');
}
// Keep headers sticky to the page unless the table needs horizontal scrolling.
const classTable = $('class-results');
const classContainer = classTable.parentElement;
const classResize = new ResizeObserver(() => {
  classContainer.classList.toggle('wide', classTable.offsetWidth > classContainer.clientWidth);
});
classResize.observe(classTable);
classResize.observe(classContainer);
const publishGroupComments = initComments({ exam, persist,
  pupils: (wholeGroup = false) => (wholeGroup ? roster : students).map(s => ({
    ...s, label: wholeGroup ? `${s.className} · ${s.name}` : studentLabel(s)
  })),
  destination: () => {
    if (demo || !contextKey) return;
    const school = origin, account = teacher, selected = selectedReport();
    const matching = reports.filter(r => r.kind === 'report' && r.periodId === selected.rpcId);
    const report = selected.kind === 'report' ? selected : matching.length === 1 ? matching[0] : undefined;
    return { school, account, course: chosen, classes: courseClasses, report,
      request(method, args) {
        if (demo || teacher !== account || !contextKey?.startsWith(`examenteller-v1|${school}|${account}|`))
          throw new Error('Controleer de school en verbind opnieuw.');
        return rpc(method, args, school);
      } };
  }
});
$('show-categories').onchange = renderClassOverview;
let classView = 'table';
const views = ['table', 'chart', 'boxplot'];
for (const view of views) {
  const button = $('view-' + view).cloneNode(true);
  button.id = 'council-view-' + view;
  button.setAttribute('aria-controls', 'council-results');
  $('council-views').append(button);
  button.onclick = () => {
    councilView = view;
    for (const id of views) $('council-view-' + id).setAttribute('aria-pressed', String(id === view));
    $('council-chart-note').hidden = view === 'table';
    for (const entry of councilClasses) entry.updateView?.();
    pinCouncilHeaders();
  };
  $('view-' + view).onclick = () => {
    classView = view;
    for (const id of views) $('view-' + id).setAttribute('aria-pressed', String(id === view));
    renderClassOverview();
  };
}
$('chart-metric').onchange = renderClassOverview;
let chartPercent = false;
function switchChartUnit(percent) {
  chartPercent = percent;
  $('chart-points').setAttribute('aria-pressed', String(!percent));
  $('chart-percent').setAttribute('aria-pressed', String(percent));
  renderClassOverview();
}
$('chart-points').onclick = () => switchChartUnit(false);
$('chart-percent').onclick = () => switchChartUnit(true);
const percentFormat = new Intl.NumberFormat('nl-BE', { maximumFractionDigits: 1 });
function classOverviewData() {
  const e = exam();
  const detailed = $('show-categories').checked;
  const groups = e.sections.map(section => ({
    section, label: sectionLabel(section), categories: detailed ? sectionCategories(section) : []
  }));
  const columns = groups.flatMap(({ section, categories }) => [
    ...categories.map(name => ({ name, score: id => categoryTotals(e, id, name, section) })),
    { name: detailed ? 'Subtotaal' : sectionLabel(section), score: id => sectionTotals(e, id, section), subtotal: detailed }
  ]);
  columns.push({ name: 'Totaal', score: id => examTotals(e, id) });
  const rows = students.map(student => ({
    student,
    scores: columns.map(column => column.score(student.id))
  }));
  const classes = new Map();
  for (const row of rows) {
    const id = row.student.classID;
    if (!classes.has(id)) classes.set(id, []);
    classes.get(id).push(row);
  }
  const stats = columns.map((_, i) => classStats(rows.map(row => row.scores[i])));
  const context = `${classLabel()} · ${e.name} · ${students.length} leerlingen`;
  return { detailed, groups, columns, rows, classes, stats, context, grouped: $('class').value === 'all' };
}
function cell(t) {
  return !t.answered && !t.pending ? '—' : fmt(t.scored) + (t.answered < t.count ? '*' : '');
}
function councilScores({ columns, pupils }, classID) {
  return pupils.map(pupil => ({
    id: 'bar-pupil_' + pupil.uid + '_' + classID, name: pupil.name,
    scores: columns.map(({ key }) => {
      const { text = '', low } = pupil.scores[key] ?? {};
      const number = text.trim().replace(',', '.').replace(/\s*%$/, '');
      const scored = /^\d+(?:\.\d+)?$/.test(number) ? Number(number) : NaN;
      return { text, low, scored, answered: Number(Number.isFinite(scored)), count: 1 };
    })
  }));
}
function councilChart(section, { columns }, rows, previous) {
  const table = section.querySelector('.class-scroll');
  const chart = document.createElement('div');
  chart.className = 'council-chart';
  chart.innerHTML = '<div class="chart-heading"><label>Score<select></select></label><span class="muted"></span></div><div></div>';
  section.append(chart);
  const select = chart.querySelector('select'), info = chart.querySelector('span'), body = chart.lastElementChild;
  const metrics = columns.map(({ title, name }, index) => ({
    index, label: [title, name].filter(Boolean).join(' › '), type: councilType(name)
  }));
  select.add(new Option('Alle', 'all'));
  const types = new Set(metrics.map(m => m.type).filter(Boolean));
  for (const type of types) {
    const count = metrics.filter(m => m.type === type).length;
    if (count > 1 && count < metrics.length) select.add(new Option('Alle vakken · ' + type, 'type:' + type));
  }
  if (previous?.value.startsWith('type:') && [...select.options].some(o => o.value === previous.value))
    select.value = previous.value;
  for (const m of metrics) {
    const option = new Option(m.label, String(m.index));
    option.dataset.key = columns[m.index].key;
    select.add(option);
    if (previous?.dataset.key === option.dataset.key) option.selected = true;
  }
  function draw() {
    const shown = metrics.filter(m => select.value === 'all' || select.value === 'type:' + m.type || select.value === String(m.index));
    const single = shown.length === 1;
    let scale = 100;
    for (const row of rows) for (const { index } of shown) {
      const score = row.scores[index];
      if (score.answered && score.scored > scale) scale = Math.ceil(score.scored / 10) * 10;
    }
    const stats = single && classStats(rows.map(row => row.scores[shown[0].index]));
    info.textContent = stats?.count ? `Gemiddelde ${fmt(roundedAverage(stats.average))} · Mediaan ${fmt(stats.median)} · ${stats.count} scores`
      : councilView === 'boxplot' ? 'Scoreverdeling per vak' : 'Rapportcijfers per leerling';
    if (councilView === 'boxplot') {
      info.textContent += ' · De blauwe rechthoek toont de middelste 50%, de donkere lijn de mediaan en de oranje stippen de uitschieters.';
      body.innerHTML = boxPlots(shown, rows, false, scale);
      return;
    }
    const axis = `<div class="chart-row chart-axis"><span>${single ? 'Leerling' : 'Vak'}</span>
      <div><span>0</span><span>${fmt(scale / 2)}</span><span>${fmt(scale)}</span></div><span>Score</span></div>`;
    body.innerHTML = axis + rows.map(row => {
      const bars = shown.map(({ index, label }) => {
        const score = row.scores[index];
        const width = score.answered ? 100 * (score.scored / scale) : 0;
        return `<div class="chart-row${score.low ? ' below-half' : ''}">
          <span>${escape(single ? row.name : label)}</span>
          <div class="chart-track" aria-hidden="true"><div style="width:${width}%"></div></div>
          <strong>${escape(score.text || '—')}</strong></div>`;
      }).join('');
      return `<div id="${escape(row.id)}" class="${single ? 'single-pupil' : 'chart-pupil'}">${single ? '' : '<h4>' + escape(row.name) + '</h4>'}${bars}</div>`;
    }).join('');
  }
  select.onchange = draw;
  return () => {
    chart.hidden = councilView === 'table';
    table.hidden = !chart.hidden;
    if (!chart.hidden) draw();
  };
}
function boxPlots(metrics, rows, percent, reportScale = null) {
  return metrics.map(({ index, label, key }) => {
    const plot = boxPlotStats(rows.map(row => row.scores[index]));
    const max = reportScale ?? rows[0].scores[index].max;
    const format = value => percent ? percentFormat.format(100 * value / max) + '%' : fmt(value);
    const pos = value => 100 * value / max;
    const heading = `<header><strong>${escape(label)}</strong><span>${plot?.values.length ?? 0} / ${rows.length} ${reportScale ? 'scores' : 'nagekeken'}</span></header>`;
    if (!plot || !max) return `<section class="boxplot">${heading}${reportScale ? 'Geen numerieke scores' : 'Geen volledige scores'}</section>`;
    const { values, low, q1, median, q3, high } = plot;
    const entries = rows.filter(row => isCompletedScore(row.scores[index]))
      .sort((a, b) => a.scores[index].scored - b.scores[index].scored)
      .map(row => {
        const score = row.scores[index];
        const name = reportScale ? row.name : studentLabel(row.student);
        const value = reportScale ? score.text : format(score.scored);
        return `<li><span>${escape(name)}</span><strong>${escape(value)}</strong></li>`;
      });
    const span = (name, from, to) => `<i class="${name}" style="left:${pos(from)}%;width:${pos(to) - pos(from)}%"></i>`;
    const counts = new Map();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    const dots = [...counts].map(([value, n]) => `<i class="plot-dot${value < low || value > high ? ' outlier' : ''}"
      style="left:${pos(value)}%" title="${format(value)} · ${n}×"></i>`).join('');
    return `<section class="boxplot${key === 'total' ? ' chart-total' : ''}">${heading}
      <div class="plot-scale" aria-hidden="true">${[0, .25, .5, .75, 1].map(f => `<span>${format(max * f)}</span>`).join('')}</div>
      <div class="plot-track" aria-hidden="true">${span('whiskers', low, high)}${span('quartiles', q1, q3)}
        <i class="plot-median" style="left:${pos(median)}%"></i>${dots}</div>
      <div class="plot-summary"><span>Min. ${format(values[0])}</span><span>Q1 ${format(q1)}</span>
        <strong>Mediaan ${format(median)}</strong><span>Q3 ${format(q3)}</span><span>Max. ${format(values.at(-1))}</span></div>
      <details><summary>Alle scores (${values.length})</summary><ul>${entries.join('')}</ul></details>
    </section>`;
  }).join('');
}
function renderClassChart({ groups, columns, rows, classes, stats, grouped }) {
  const metric = $('chart-metric');
  const total = { key: 'total', label: 'Totaal', index: columns.length - 1 };
  const choices = [total, { key: 'all', label: 'Alle', index: total.index }];
  const sections = [];
  let start = 0;
  for (const { section, label, categories } of groups) {
    const sectionMetric = { key: JSON.stringify([section.id]), label, index: start + categories.length };
    sections.push(sectionMetric);
    choices.push(sectionMetric);
    categories.forEach((name, i) => choices.push({
      key: JSON.stringify([section.id, name]), label: label + ' › ' + name, index: start + i
    }));
    start += categories.length + 1;
  }
  if (classView === 'boxplot') {
    $('chart-bars').innerHTML = boxPlots([...sections, total], rows, chartPercent);
    return;
  }
  const selected = choices.find(c => c.key === metric.value) ?? choices[0];
  metric.replaceChildren(...choices.map(c => new Option(c.label, c.key)));
  metric.value = selected.key;
  const all = selected.key === 'all';
  const stat = stats[selected.index], maximum = rows[0].scores[selected.index].max;
  const ratio = (value, max, partial = false) => {
    if (value == null || (chartPercent && !max)) return '—';
    const mark = partial ? '*' : '';
    return chartPercent ? percentFormat.format(100 * value / max) + '%' + mark : fmt(value) + mark + ' / ' + fmt(max);
  };
  $('chart-stats').innerHTML = `
    <span>Gemiddelde${all ? ' (totaal)' : ''}<strong>${ratio(chartPercent ? stat.average : roundedAverage(stat.average), maximum)}</strong></span>
    <span>Mediaan${all ? ' (totaal)' : ''}<strong>${ratio(stat.median, maximum)}</strong></span>
    <span>Volledig nagekeken<strong>${stat.count} / ${rows.length}</strong></span>`;
  const bar = (row, metric) => {
    const t = row.scores[metric.index], max = t.max;
    const score = t.answered || t.pending ? ratio(t.scored, max, t.answered < t.count) : '—';
    const width = max > 0 ? Math.max(0, Math.min(100, 100 * t.scored / max)) : 0;
    return `<div class="chart-row${belowHalf(t) ? ' below-half' : ''}${all && metric === total ? ' chart-total' : ''}">
      <span>${escape(all ? metric.label : row.student.name)}</span>
      <div class="chart-track" aria-hidden="true"><div style="width:${width}%"></div></div>
      <strong>${score}</strong></div>`;
  };
  const pupilBars = row => all
    ? `<section class="chart-pupil"><h4>${escape(row.student.name)}</h4>${sections.map(section => bar(row, section)).join('')}${bar(row, total)}</section>`
    : bar(row, selected);
  $('chart-bars').innerHTML = `<div class="chart-row chart-axis" aria-hidden="true">
    <span>${all ? 'Onderdeel' : 'Leerling'}</span><div><span>0%</span><span>50%</span><span>100%</span></div><span>Score</span></div>` +
    [...classes.values()].map(group => (grouped ? `<h3>${escape(group[0].student.className)}</h3>` : '') +
      group.map(pupilBars).join('')).join('');
}
function renderClassOverview() {
  const data = classOverviewData();
  const { detailed, groups, columns, rows, classes, stats, context, grouped } = data;
  $('class-context').textContent = context;
  const boxplot = classView === 'boxplot';
  classContainer.hidden = classView !== 'table';
  $('class-chart').hidden = classView === 'table';
  $('boxplot-title').hidden = $('boxplot-legend').hidden = !boxplot;
  $('chart-metric').closest('label').hidden = $('chart-stats').hidden = boxplot;
  $('show-categories').closest('label').hidden = $('class-legend').hidden = boxplot;
  if (classView !== 'table') return renderClassChart(data);
  const statRow = (label, key) => `<tr><th scope="row">${label}</th>${stats.map(s =>
    `<td>${s.count ? fmt(key === 'average' ? roundedAverage(s[key]) : s[key]) : '—'}</td>`).join('')}</tr>`;
  $('class-results').innerHTML = `
    <colgroup></colgroup>${groups.map(({ categories }) => `<colgroup span="${categories.length + 1}"></colgroup>`).join('')}<colgroup></colgroup>
    <thead><tr><th rowspan="${detailed ? 2 : 1}" scope="col">Leerling</th>
      ${detailed ? groups.map(({ section, categories }) =>
        `<th scope="colgroup" colspan="${categories.length + 1}">${escape(sectionLabel(section))}</th>`).join('') +
        `<th rowspan="2" scope="col">Totaal<small>/ ${fmt(rows[0].scores.at(-1).max)}</small></th></tr><tr>` : ''}
      ${(detailed ? columns.slice(0, -1) : columns).map(({ name, subtotal }, i) =>
        `<th scope="col" class="${subtotal ? 'subtotal' : ''}">${escape(name)}<small>/ ${fmt(rows[0].scores[i].max)}</small></th>`).join('')}</tr></thead>
    ${[...classes.values()].map(group => `<tbody>
      ${grouped ? `<tr><th scope="rowgroup" colspan="${columns.length + 1}"><span>${escape(group[0].student.className)}</span></th></tr>` : ''}
      ${group.map(row => `<tr><th scope="row">${escape(row.student.name)}</th>${row.scores.map((t, i) =>
        `<td class="${columns[i].subtotal ? 'subtotal' : ''}${belowHalf(t) ? ' below-half' : ''}">${cell(t)}</td>`).join('')}</tr>`).join('')}
    </tbody>`).join('')}
    <tfoot>${statRow('Gemiddelde', 'average')}${statRow('Mediaan', 'median')}
      <tr><th scope="row">Volledig nagekeken</th>${stats.map(s => `<td>${s.count} / ${students.length}</td>`).join('')}</tr>
    </tfoot>`;
}
$('show-class').onclick = event => {
  event.preventDefault();
  if (busy) return;
  viewingClass = true;
  render();
  $('class-title').focus({ preventScroll: true });
};
$('open-import').onclick = () => {
  $('import-context').textContent = `${chosen.direction} · ${chosen.course} · ${selectedReport().name}`;
  $('import-dialog').showModal();
};
$('push').onclick = () => $('publish-dialog').showModal();
$('close-publish').onclick = () => $('publish-dialog').close();
$('publish-comments').onclick = () => {
  $('publish-dialog').close();
  publishGroupComments();
};
$('publish-evaluations').onclick = () => run(async () => {
  $('publish-dialog').close();
  if (demo || !exam() || !contextKey || !students.length) return;
  const report = selectedReport(), period = report.kind === 'period' ? report.rpcId : report.periodId;
  if (!period) throw new Error('Kies de bijbehorende periode bij Rapport. Dit rapport heeft geen unieke periode.');
  const school = origin, course = chosen;
  if (!contextKey.startsWith(`examenteller-v1|${school}|${teacher}|`)) throw new Error('Controleer de school en verbind opnieuw.');
  const context = { teacher, period, course, classes: courseClasses };
  const request = (method, args) => rpc(method, args, school);
  const dialog = $('push-dialog'), cancel = $('push-cancel'), confirm = $('push-confirm');
  const today = new Date().toLocaleDateString('sv-SE');
  const pupils = students;
  if (String(await request('getSessionUser', [])) !== String(teacher)) throw new Error('Controleer de aangemelde leerkracht en verbind opnieuw.');
  const data = await request('getEvaluations', [period, teacher, [course.courseID], course.groupID, 0, [course.modelID, course.groupID]]);
  if (!Array.isArray(data?.head) || Number(data.periodStatus ?? 0) !== 0) throw new Error('Controleer of de periode open is in Smartschool.');
  const items = evaluationPlan(exam(), pupils, today, data.head);
  const ready = items.filter(item => !item.skip);
  const marks = ready.reduce((sum, item) => sum + item.marks.length, 0);
  $('push-context').textContent = [new URL(school).hostname, course.direction, course.course, report.name,
    'Periode ' + period, exam().name, 'Scores voor ' + [...new Set(pupils.map(p => p.className))].join(', ')].join(' · ');
  $('push-list').replaceChildren(...items.map(item => {
    const li = document.createElement('li');
    const label = item.name + (item.abbreviation ? ' (' + item.abbreviation + ')' : '');
    li.textContent = [label, item.date.split('-').reverse().join('/'), fmt(item.max) + ' punten',
      item.skip || item.marks.length + ' van ' + pupils.length + ' scores'].join(' · ');
    return li;
  }));
  const status = $('push-status');
  status.textContent = ready.length ? `${ready.length} nieuwe evaluatie(s) en ${marks} score(s). Zonder ingestelde datum wordt vandaag gebruikt.` : 'Geen nieuwe evaluaties om aan te maken.';
  confirm.hidden = !ready.length;
  cancel.textContent = 'Annuleren';
  cancel.onclick = () => dialog.close();
  dialog.oncancel = event => { if (cancel.disabled) event.preventDefault(); };
  confirm.onclick = () => run(async () => {
    if (!dialog.open || confirm.hidden || !ready.length) return;
    confirm.hidden = cancel.disabled = true;
    const progress = { created: 0, saved: 0 };
    const summary = () => `Smartschool bevestigde ${progress.created} van ${ready.length} evaluatie(s) en ${progress.saved} van ${marks} score(s).`;
    try {
      status.textContent = 'Bezig met versturen… Laat SmartTeacher en Smartschool open.';
      await navigator.locks.request('smartteacher-push-' + school, async () => {
        await sendEvaluations(ready, context, request, progress, name => {
          status.textContent = `Bezig met “${name}”. ${summary()} Laat beide tabbladen open.`;
        });
      });
      status.textContent = summary() + ' Vernieuw het puntenboek om de resultaten te bekijken.';
      setConnected(true);
    } catch (error) {
      status.textContent = 'Gestopt. ' + error.message + ' ' + summary() + ' Controleer het puntenboek voordat je verdergaat. Eerdere wijzigingen blijven bewaard.';
    } finally {
      cancel.disabled = false;
      cancel.textContent = 'Sluiten';
      cancel.focus();
    }
  });
  dialog.showModal();
});
$('close-import').onclick = () => $('import-dialog').close();
$('import-file').onclick = () => $('import').click();
$('load-evaluations').onclick = () => run(async () => {
  $('import-dialog').close();
  const report = selectedReport();
  if (demo || !report || !contextKey) return;
  const periodId = report.kind === 'period' ? report.rpcId : report.periodId;
  if (!periodId) throw new Error('Geen unieke periode gevonden voor dit rapport. Kies de bijbehorende periode bij Rapport en laad opnieuw.');
  notice('Evaluaties uit Smartschool laden…');
  const data = await rpc('getEvaluations', [periodId, teacher, [chosen.courseID], chosen.groupID, 0, [chosen.modelID, chosen.groupID]]);
  setConnected(true);
  const name = `${chosen.course} · ${report.name.split(' · ')[0]}`;
  const imported = examFromEvaluations(data, name, periodId, chosen.courseID, roster);
  if (!imported) return notice('Geen puntenevaluaties gevonden voor deze selectie. Er is geen examen aangemaakt.');
  if (!Array.isArray(data.details?.stream)) {
    throw new Error('Alleen evaluatietitels ontvangen. Laad SmartTeacher opnieuw via chrome://extensions, open de extensie opnieuw en laad de evaluaties nogmaals.');
  }
  let suffix = 2;
  while (db.exams.some(e => e.name === imported.name)) imported.name = `${name} (${suffix++})`;
  db.exams.push(imported);
  db.selected = imported.id;
  viewingClass = true;
  history = [];
  questionIndex = 0;
  persist();
  render();
  const count = imported.sections.length;
  const results = Object.values(imported.scores).reduce((sum, scores) => sum + Object.keys(scores).length, 0);
  if (!results) {
    const cells = data.details.stream;
    const ids = new Set(roster.map(s => s.id));
    const reason = !cells.length ? 'Smartschool gaf geen leerlingpunten terug.'
      : !cells.some(cell => ids.has(cell.r)) ? 'De leerlingen uit Smartschool komen niet overeen met deze groep.'
      : 'Geen bruikbare scores gevonden voor de geladen evaluaties.';
    return notice(`${reason} Controleer het vak en de periode. Het nieuwe examen bevat alleen de onderdelen.`, 'warning');
  }
  if (!students.some(student => imported.scores[student.id])) {
    return notice(`${results} scores geladen voor andere klassen. Kies Alle bij Klas om ze te bekijken.`, 'warning');
  }
  notice(`Examen “${imported.name}” aangemaakt met ${count} ${count === 1 ? 'onderdeel' : 'onderdelen'} en ${results} ${results === 1 ? 'score' : 'scores'} uit Smartschool.`);
});
let pendingScore = '';
function previewScore(text) {
  const row = document.querySelector('.question.active');
  const mistakes = row.classList.contains('mistakes');
  const score = row.querySelector(mistakes ? '.question-category' : '.question-score b');
  if (!pendingScore) {
    score.dataset.original = score.textContent;
    row.focus({ preventScroll: true });
    row.onblur = () => previewScore('');
    scrollQuestion();
  }
  pendingScore = text;
  score.textContent = text && mistakes ? `Aftrek: −${text} · Enter om toe te voegen` : text || score.dataset.original;
  score.classList.toggle('pending-score', !!text);
  if (!text) row.onblur = null;
}
function render() {
  if (pendingScore) previewScore('');
  const e = exam(), student = students.find(s => s.id === studentId);
  select('exam-select', db.exams.map(e => ({ id: e.id, name: e.name })), db.selected);
  refreshDisabled(); renderStudents();
  const overview = viewingClass && !!contextKey && !!student && (!!e || !demo);
  $('no-exams').hidden = !contextKey || !!e || overview;
  $('council').hidden = !councilMode();
  document.querySelector('.exam-toolbar').hidden = document.querySelector('footer').hidden = councilMode();
  $('empty').hidden = councilMode() || !$('no-exams').hidden || (!!e && !!student) || overview;
  $('scoring').hidden = viewingClass || !e || !student;
  $('class-overview').hidden = !overview;
  if (!overview && !councilMode() && sidebar.hidden) setSidebarVisible(true);
  $('comments').hidden = $('class-controls').hidden = $('class-legend').hidden = !e;
  classContainer.hidden = !e || classView !== 'table';
  $('class-chart').hidden = !e || classView === 'table';
  $('boxplot-legend').hidden = !e || classView !== 'boxplot';
  if (overview && !e) $('class-context').textContent = `${classLabel()} · ${selectedReport().name} · Kies Importeren om evaluaties en scores te laden.`;
  $('show-class').setAttribute('aria-current', viewingClass ? 'page' : 'false');
  if (!e || !student) return;
  if (viewingClass) return renderClassOverview();
  const qs = scoringItems(e), t = examTotals(e, studentId);
  questionIndex = Math.max(0, Math.min(questionIndex, qs.length - 1));
  showShortcuts(qs[questionIndex]?.mode === 'mistakes');
  $('exam-title').textContent = `${student.className ?? classLabel()} / ${chosen.course} / ${e.name}`;
  $('student-name').textContent = student.name.replace(/^\d+\.\s*/, '');
  $('progress-label').textContent = `${t.answered} van ${t.count} ${progressUnit()} ingevoerd · ${selectedReport()?.name ?? ''}`;
  $('total').textContent = `${fmt(t.scored)} / ${fmt(t.max)}`;
  $('total').classList.toggle('below-half', belowHalf(t));
  $('total-status').textContent = t.answered === t.count ? 'Volledig nagekeken' : 'Voorlopig totaal · nog niet volledig';
  $('progress-bar').style.width = `${t.count ? t.answered / t.count * 100 : 0}%`;
  let index = 0;
  $('questions').innerHTML = e.sections.map(s => {
    const subtotal = sectionTotals(e, studentId, s);
    const date = s.date ? `<small class="section-date">${escape(s.date.split('-').reverse().join('/'))}</small>` : '';
    const scoreClass = belowHalf(subtotal) ? 'below-half' : '';
    const header = `<div class="section-head"><span>${escape(sectionLabel(s))}${date}</span><span class="${scoreClass}">${s.mode === 'mistakes' && !subtotal.answered && !subtotal.pending ? '—' : fmt(subtotal.scored)} / ${fmt(subtotal.max)}</span></div>`;
    if (s.mode === 'mistakes') {
      const active = index === questionIndex, entry = e.scores[studentId]?.[s.id];
      const itemIndex = index++;
      const chips = entry?.deductions.map((amount, i) => {
        const label = `Fout ${i + 1} verwijderen (${fmt(amount)} punten aftrek)`;
        return `<button type="button" data-item="${itemIndex}" data-deduction="${i}" title="${label}" aria-label="${label}">−${fmt(amount)} <span aria-hidden="true">×</span></button>`;
      }).join('');
      return `<section class="section">${header}<button class="question mistakes ${active ? 'active' : ''}" data-question="${itemIndex}" aria-pressed="${active}">
        <span class="question-label">Fouten tellen: ${entry?.deducted ? fmt(-entry.deducted) : '0'} punten
          <span class="question-category">${entry?.done ? 'Afgerond' : 'Tab of spatie om af te ronden'}</span>
        </span><span class="question-score ${scoreClass}"><b>${fmt(s.maxScore - (entry?.deducted ?? 0))}</b><em> / ${fmt(s.maxScore)}</em></span>
      </button>${chips ? `<div class="deductions" role="group" aria-label="Fouten in ${escape(s.name)}">${chips}</div>` : ''}</section>`;
    }
    return `<section class="section">${header}${s.questions.map((q, qi) => {
      const i = index++, value = e.scores[studentId]?.[q.id];
      return `<button class="question ${i === questionIndex ? 'active' : ''}" data-question="${i}" aria-pressed="${i === questionIndex}"><span class="question-num">${String(qi + 1).padStart(2, '0')}</span><span class="question-label">${escape(q.category || 'Vraag')}</span><span class="question-score"><b>${value === undefined ? '—' : fmt(value)}</b><em> / ${fmt(q.max)}</em></span></button>`;
    }).join('')}</section>`;
  }).join('');
  $('section-totals').innerHTML = e.sections.map(s => summaryRow(s.name, sectionTotals(e, studentId, s))).join('');
  $('category-totals').innerHTML = e.sections.map(s => {
    const categories = sectionCategories(s);
    return categories.length ? `<div class="category-section"><strong>${escape(s.name)}</strong>${categories.map(c => summaryRow(c, categoryTotals(e, studentId, c, s))).join('')}</div>` : '';
  }).join('');
  $('undo').disabled = !history.length;
  $('category-totals').previousElementSibling.hidden = !$('category-totals').childElementCount;
  const si = students.findIndex(s => s.id === studentId);
  $('previous').disabled = si <= 0;
}
function belowHalf(t) {
  return (t.answered > 0 || t.pending) && t.scored < t.max / 2;
}
function summaryRow(name, t) { return `<div class="summary-row"><span>${escape(name)}</span><strong class="${belowHalf(t) ? 'below-half' : ''}">${fmt(t.scored)} / ${fmt(t.max)}</strong></div>`; }
let alertAudio;
function soundAlert(message, warning = false) {
  notice(message, warning ? 'warning' : true);
  playChime(660, 440);
}
function playChime(first, second) {
  try {
    alertAudio ??= new AudioContext();
    if (alertAudio.state === 'suspended') alertAudio.resume().catch(() => {});
    const start = alertAudio.currentTime;
    const tone = alertAudio.createOscillator();
    const volume = alertAudio.createGain();
    tone.frequency.setValueAtTime(first, start);
    tone.frequency.setValueAtTime(second, start + 0.12);
    for (const time of [start, start + 0.12]) {
      volume.gain.setValueAtTime(0, time);
      volume.gain.linearRampToValueAtTime(0.16, time + 0.008);
      volume.gain.linearRampToValueAtTime(0, time + 0.105);
    }
    tone.connect(volume).connect(alertAudio.destination);
    tone.start(start);
    tone.stop(start + 0.23);
  } catch {
    // Keep visual feedback available if the browser cannot initialise audio.
  }
}
function countMistakes(section, deduction) {
  const e = exam(), previous = e.scores[studentId]?.[section.id];
  const finish = deduction === undefined;
  if (!finish && previous?.deducted === section.maxScore) {
    if (pendingScore) previewScore('');
    return notice('De score is al nul.');
  }
  if (!previous?.done || !finish) {
    try { recordMistakes(e, studentId, section, deduction); }
    catch (error) { return soundAlert(error.message); }
    history.push({ examId: e.id, studentId, questionId: section.id, previous });
    persist();
  }
  if (finish) {
    if (questionIndex < scoringItems(e).length - 1) questionIndex++;
    else {
      playChime(660, 880);
      notice('Laatste onderdeel afgerond. Controleer het totaal en ga naar de volgende leerling.');
    }
  }
  render();
  scrollQuestion();
}
function recordScore(value) {
  if (busy || $('editor').open || !exam() || !studentId) return;
  const e = exam(), q = scoringItems(e)[questionIndex];
  if (!q) return;
  try {
    const previous = e.scores[studentId]?.[q.id];
    setScore(e, studentId, q.id, value);
    history.push({ examId: e.id, studentId, questionId: q.id, previous });
    const number = questionIndex + 1;
    const last = questionIndex === scoringItems(e).length - 1;
    if (!last) questionIndex++;
    else playChime(660, 880);
    persist(); render();
    notice(last ? 'Laatste vraag ingevuld. Controleer het totaal en ga naar de volgende leerling.' : `Vraag ${number}: ${fmt(value)} punten. Volgende vraag geselecteerd.`);
    scrollQuestion();
  } catch (error) { soundAlert(error.message); }
}
function clearScore() {
  if (!exam() || !studentId || busy) return;
  const q = scoringItems(exam())[questionIndex], scores = exam().scores[studentId];
  if (!q || !Object.hasOwn(scores ?? {}, q.id)) return;
  history.push({ examId: exam().id, studentId, questionId: q.id, previous: scores[q.id] });
  delete scores[q.id]; persist(); render(); notice('Score gewist.');
}
function undo() {
  const action = history.pop(); if (!action) return;
  const e = db.exams.find(e => e.id === action.examId); if (!e) return;
  e.scores[action.studentId] ??= {};
  if (action.previous === undefined) delete e.scores[action.studentId][action.questionId];
  else e.scores[action.studentId][action.questionId] = action.previous;
  db.selected = e.id; studentId = action.studentId;
  questionIndex = scoringItems(e).findIndex(q => q.id === action.questionId);
  persist(); render(); focusMistakes(); notice('Laatste wijziging ongedaan gemaakt.'); scrollQuestion();
}
const footer = document.querySelector('footer');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--footer-height', footer.offsetHeight + 'px');
}).observe(footer);
function scrollQuestion() { document.querySelector('.question.active')?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }
function navigateStudent(delta) {
  const i = students.findIndex(s => s.id === studentId) + delta;
  if (delta > 0 && i === students.length) {
    soundAlert('Je bent al bij de laatste leerling.', true);
    return;
  }
  if (!students[i]) return;
  selectStudent(students[i].id);
  document.querySelector('.student.active')?.scrollIntoView({ block: 'nearest' });
  scrollQuestion();
}
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type })), a = document.createElement('a');
  a.href = url; a.download = name.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_'); a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function openEditor(definition) {
  draft = structuredClone(definition);
  for (const section of draft.sections) {
    section.useCategories ??= section.questions.some(q => q.category);
  }
  resetCategory();
  $('edit-name').value = draft.name;
  $('editor-error').textContent = '';
  renderEditor();
  $('editor').showModal();
  $('editor').querySelector('.dialog-body').scrollTop = 0;
}
let editingCategory = -1;
function resetCategory() {
  editingCategory = -1;
  $('category-name').value = '';
  $('category-error').textContent = '';
  $('add-category').textContent = 'Toevoegen';
}
$('categories').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  resetCategory();
  const i = Number(button.dataset.index);
  if (button.dataset.action === 'rename') {
    editingCategory = i;
    $('category-name').value = draft.categories[i];
    $('category-name').select();
    $('add-category').textContent = 'Hernoemen';
  } else {
    if (draft.sections.some(s => s.useCategories && s.questions.some(q => q.category === draft.categories[i]))) {
      $('category-error').textContent = 'Deze subcategorie is nog in gebruik. Wijs de vragen eerst aan een andere subcategorie toe.';
      return;
    }
    for (const section of draft.sections) {
      if (section.categoryMaxima) delete section.categoryMaxima[draft.categories[i]];
      for (const q of section.questions) if (q.category === draft.categories[i]) q.category = '';
    }
    draft.categories.splice(i, 1);
    renderEditor();
  }
};
function commitCategory() {
  const name = $('category-name').value.trim();
  if (!name || draft.categories.some((c, i) => i !== editingCategory && c.toLowerCase() === name.toLowerCase())) {
    $('category-error').textContent = 'Vul een unieke categorienaam in.';
    return false;
  }
  if (editingCategory < 0) draft.categories.push(name);
  else {
    const old = draft.categories[editingCategory];
    draft.categories[editingCategory] = name;
    for (const template of draft.comments?.templates ?? []) {
      for (const field of template.fields) if (field.category === old) field.category = name;
    }
    for (const section of draft.sections) if (Object.hasOwn(section.categoryMaxima ?? {}, old)) {
      section.categoryMaxima = Object.fromEntries(Object.entries(section.categoryMaxima).map(([key, value]) => [key === old ? name : key, value]));
    }
    for (const section of draft.sections) for (const q of section.questions) {
      if (q.category === old) q.category = name;
    }
  }
  resetCategory();
  renderEditor();
  return true;
}
$('add-category').onclick = commitCategory;
$('category-name').onkeydown = event => {
  if (event.key === 'Enter') { event.preventDefault(); commitCategory(); }
};
const categoryKeys = 'azertyuiop';
const maxKeys = Object.keys(KEY_SCORES).filter(key => KEY_SCORES[key] > 0);
const maxLegend = maxKeys.map(key => `<kbd>${key}</kbd>${fmt(KEY_SCORES[key])}`).join(' &nbsp; ');
function sectionLabel(s) {
  const name = s.name.trim() || 'Naamloos onderdeel';
  return s.abbreviation?.trim() ? `${name} (${s.abbreviation.trim()})` : name;
}
function sectionSummary(s) {
  const count = s.questions.length;
  const max = s.maxScore ?? s.questions.reduce((sum, q) => sum + q.max, 0);
  const date = s.date ? s.date.split('-').reverse().join('/') + ' · ' : '';
  if (s.mode === 'mistakes') return `<strong>${escape(sectionLabel(s))}</strong><span>${escape(date)}Fouten tellen · ${s.maxScore ? fmt(max) + ' punten' : 'Kies een maximum'}</span>`;
  return `<strong>${escape(sectionLabel(s))}</strong><span>${escape(date)}${count} ${count === 1 ? 'vraag' : 'vragen'} · ${fmt(max)} punten</span>`;
}
function renderEditor() {
  const manageCategories = draft.sections.some(s => s.useCategories);
  $('category-editor').hidden = !manageCategories;
  $('categories').hidden = !manageCategories;
  if (!manageCategories) resetCategory();
  const closed = new Set([...$('edit-sections').querySelectorAll('details:not([open])')].map(el => el.dataset.id));
  $('categories').innerHTML = draft.categories.map((name, i) =>
    `<span><button type="button" data-index="${i}" data-action="rename" title="Hernoemen">${categoryKeys[i] ? `<kbd>${categoryKeys[i].toUpperCase()}</kbd> ` : ''}${escape(name)} ✎</button><button type="button" data-index="${i}" aria-label="${escape(name)} verwijderen">×</button></span>`
  ).join('');
  const choices = current => '<option value="">Kies een subcategorie</option>' + draft.categories.map(c =>
    `<option value="${escape(c)}" ${c === current ? 'selected' : ''}>${escape(c)}</option>`
  ).join('');
  $('edit-sections').innerHTML = draft.sections.map((s, si) => {
    const raw = s.questions.reduce((sum, q) => sum + q.max, 0);
    const mistakes = s.mode === 'mistakes';
    const needsCategories = s.useCategories && !draft.categories.length;
    const categories = s.useCategories ? sectionCategories(s) : [];
    return `<details class="edit-section" data-id="${escape(s.id)}" ${closed.has(s.id) ? '' : 'open'}>
      <summary>${sectionSummary(s)}</summary>
      <div class="edit-section-top"><label>Onderdeel<input data-section="${si}" data-field="name" value="${escape(s.name)}" placeholder="Naam onderdeel" required></label>
        <label>Afkorting<input data-section="${si}" data-field="abbreviation" value="${escape(s.abbreviation)}"></label>
        <label>Datum<input type="date" data-section="${si}" data-field="date" value="${escape(s.date)}"></label>
        <button type="button" class="remove" data-remove-section="${si}">Verwijder onderdeel</button></div>
      <div class="section-settings">
        <label>Telwijze<select data-section="${si}" data-field="mode">
          <option value="questions">Score per vraag tellen</option>
          <option value="mistakes" ${mistakes ? 'selected' : ''}>Fouten tellen</option>
        </select></label>
        <label>Maximum onderdeel<input type="number" min="0.5" step="0.5" data-section="${si}" data-field="maxScore" value="${escape(s.maxScore)}" ${mistakes ? 'required placeholder="Verplicht"' : `placeholder="Som vragen (${fmt(raw)})"`}></label>
      </div>
      ${mistakes ? '<p class="muted">Start bij het maximum. Trek punten af met h, j, k, l, m of ù. Rond af met Tab of spatie, ook bij een foutloos onderdeel.</p>' : `
      <label class="use-categories"><input type="checkbox" data-section="${si}" data-field="useCategories" ${s.useCategories ? 'checked' : ''}> Subcategorieën gebruiken</label>
      ${!s.useCategories && s.questions.some(q => q.category) ? '<p class="muted">Bij het opslaan vervallen de subcategorieën en hun maxima voor dit onderdeel. De vraagscores blijven behouden.</p>' : ''}
      ${needsCategories ? '<p class="muted">Voeg bovenaan een subcategorie toe om die aan vragen toe te wijzen.</p>' : ''}
      <div class="section-category-settings">${categories.map(c => {
        const sum = s.questions.filter(q => q.category === c).reduce((total, q) => total + q.max, 0);
        const maximum = Object.hasOwn(s.categoryMaxima ?? {}, c) ? s.categoryMaxima[c] : '';
        return `<label>Maximum ${escape(c)}<input type="number" min="0.5" step="0.5" data-section="${si}" data-category="${escape(c)}" value="${escape(maximum)}" placeholder="Som vragen (${fmt(sum)})"></label>`;
      }).join('')}</div>
      <p class="muted">Laat maxima leeg voor de som van de vragen. Ingestelde maxima rekenen de ruwe scores om en ronden naar boven af op 0,5 punt. Het examentotaal is de som van de omgerekende onderdelen.</p>
      ${s.questions.map((q, qi) => `<div class="edit-question">
        <strong class="sequence">${qi + 1}</strong>
        <label>Maximum<input data-section="${si}" data-q="${qi}" data-field="max" value="${escape(q.max)}" type="number" min="0.01" step="any" required></label>
        ${s.useCategories ? `<label>Subcategorie<select data-section="${si}" data-q="${qi}" data-field="category" required>${choices(q.category)}</select></label>` : ''}
        <button type="button" class="remove" data-remove-q="${qi}" data-section="${si}" aria-label="Vraag verwijderen">×</button>
      </div>`).join('')}
      <div class="question-actions">
        <button type="button" data-add-q="${si}">+ Vraag toevoegen</button>
        <button type="button" data-quick="${si}" ${s.useCategories ? 'data-category-keys' : ''} ${needsCategories ? 'disabled' : ''} aria-pressed="false" aria-describedby="quick-tip-${si}">Snelinvoer</button>
        <div class="quick-hint" id="hint-${si}">Maximum ${maxLegend} ${s.useCategories ? ' → categorie via de letters bovenaan' : ' · Eén toets per vraag'}
          <strong role="status"></strong>
        </div>
        <span role="tooltip" id="quick-tip-${si}">Klik om te starten. ${s.useCategories ? 'Druk eerst op de toets voor het maximum en daarna op de categorieletter. Zo voegt J gevolgd door A een vraag van 1 punt toe aan de eerste categorie.' : 'Elke maximumtoets voegt direct een vraag zonder categorie toe.'} Herhaal voor elke vraag. Druk op Esc om te stoppen.</span>
      </div>`}</details>`;
  }).join('');
}
function removeQuestionScores(ids) { for (const scores of Object.values(draft.scores)) for (const id of ids) delete scores[id]; }
async function demoMode() {
  demo = true; teacher = 'demo'; origin = 'demo'; workyear = '2026-2027';
  chosen = { key: 'demo', modelID: 'demo', groupID: 'demo', classID: 'demo', courseID: 'demo', className: '5LA', course: 'Latijn', direction: 'Latijn-Wetenschappen', year: 'Vijfde jaar' };
  options = [chosen]; reports = [{ id: 'period:demo', rpcId: 'demo', kind: 'period', name: 'Kerstrapport · ST1 (voorbeeld)' }];
  select('direction', [{ id: 'demo:demo', name: 'Vijfde jaar / Latijn-Wetenschappen' }]); select('class', [allClasses, { id: 'demo', name: '5LA' }]); select('course', [{ id: 'demo', name: 'Latijn' }]); select('report', reports);
  roster = ['1. De Smet, Emma', '2. Janssens, Lucas', '3. Peeters, Noor', '4. Willems, Arthur', '5. Maes, Louise'].map((name, i) => ({ id: `demo-${i}`, name, classID: chosen.classID, className: chosen.className }));
  courseClasses = [chosen]; filterRoster();
  setConnected(false);
  $('connection').textContent = 'Voorbeeldmodus';
  await loadReport();
}

$('connect').onclick = () => run(connect);
$('demo').onclick = () => run(demoMode);
for (const [id, fn] of [['direction', loadDirection], ['class', loadClass], ['course', loadCourse], ['report', loadReport]]) $(id).onchange = () => run(async () => {
  if (!demo) await fn();
  else if (id === 'class') { filterRoster(); render(); }
});
$('students').onclick = event => {
  const b = event.target.closest('[data-student]');
  if (!b || busy) return;
  if (councilMode()) {
    if (councilView === 'boxplot') $('council-view-chart').click();
    for (const previous of $('council-results').querySelectorAll('.selected')) previous.classList.remove('selected');
    const row = $((councilView === 'chart' ? 'bar-' : 'council-') + b.dataset.student);
    row.classList.add('selected');
    row.scrollIntoView({ block: 'center', inline: 'nearest' });
  } else if (exam()) selectStudent(b.dataset.student);
};
$('search').oninput = renderStudents;
$('questions').onclick = event => {
  const chip = event.target.closest('[data-deduction]');
  if (chip && !busy) {
    const e = exam(), section = scoringItems(e)[Number(chip.dataset.item)];
    const previous = e.scores[studentId][section.id];
    history.push({ examId: e.id, studentId, questionId: section.id, previous });
    removeMistake(e, studentId, section, Number(chip.dataset.deduction));
    persist();
    render();
    return;
  }
  const b = event.target.closest('[data-question]');
  if (b) { questionIndex = Number(b.dataset.question); render(); }
};
$('previous').onclick = () => navigateStudent(-1); $('next').onclick = () => navigateStudent(1);
$('undo').onclick = undo;
$('exam-select').onchange = () => { db.selected = $('exam-select').value; history = []; questionIndex = 0; persist(); render(); };
$('new-exam').onclick = () => openEditor(newExam());
$('edit-exam').onclick = () => openEditor(exam());
$('delete-exam').onclick = () => {
  const current = exam();
  if (!current || busy) return;
  if (!confirm(`Examen “${current.name}” verwijderen?\n\nDit verwijdert het examen en alle bijbehorende scores voor alle klassen in deze groep. Dit kan niet ongedaan worden gemaakt.`)) return;
  const index = db.exams.indexOf(current);
  db.exams.splice(index, 1);
  db.selected = (db.exams[index] ?? db.exams.at(-1))?.id ?? null;
  if (!db.selected) viewingClass = false;
  history = [];
  questionIndex = 0;
  persist();
  render();
  notice(`Examen “${current.name}” verwijderd.`);
};
for (const id of ['close-editor', 'cancel-editor']) $(id).onclick = () => $('editor').close();
$('add-section').onclick = () => {
  draft.sections.push({ id: uid(), name: '', useCategories: false, questions: [] });
  renderEditor();
  $('edit-sections').querySelector('.edit-section:last-child [data-field="name"]').focus();
};
$('edit-sections').addEventListener('invalid', event => {
  event.target.closest('details').open = true;
}, true);
$('edit-sections').oninput = event => {
  const { section, q, field, category } = event.target.dataset;
  if (category !== undefined) {
    const target = draft.sections[Number(section)];
    target.categoryMaxima = Object.fromEntries([...Object.entries(target.categoryMaxima ?? {}).filter(([key]) => key !== category), ...(event.target.value === '' ? [] : [[category, Number(event.target.value)]])]);
    return;
  }
  if (!field) return;
  const target = q === undefined ? draft.sections[Number(section)] : draft.sections[Number(section)].questions[Number(q)];
  if (field === 'useCategories') {
    target.useCategories = event.target.checked;
    renderEditor();
    $('edit-sections').querySelector(`[data-section="${section}"][data-field="useCategories"]`).focus();
    return;
  }
  if (field === 'mode') {
    const ids = [target.id, ...target.questions.map(item => item.id)];
    const scored = Object.values(draft.scores).some(scores => ids.some(id => Object.hasOwn(scores, id)));
    if ((scored || target.questions.length) && !confirm('Bij het wijzigen van de telwijze vervallen de vragen, categoriemaxima en scores van dit onderdeel. Doorgaan?')) {
      event.target.value = target.mode ?? 'questions';
      return;
    }
    removeQuestionScores(ids);
    target.questions = [];
    target.useCategories = false;
    delete target.categoryMaxima;
    target.mode = event.target.value;
    renderEditor();
    return;
  }
  if (field === 'maxScore' && event.target.value === '') delete target.maxScore;
  else target[field] = field === 'max' || field === 'maxScore' ? Number(event.target.value) : event.target.value;
  if (field === 'category') { cleanCategoryMaxima(draft.sections[Number(section)]); renderEditor(); }
  else event.target.closest('details').querySelector('summary').innerHTML = sectionSummary(draft.sections[section]);
};
function cleanCategoryMaxima(section) {
  if (section.categoryMaxima) section.categoryMaxima = Object.fromEntries(Object.entries(section.categoryMaxima).filter(([category]) => section.questions.some(q => q.category === category)));
}
function quickEntry(button, active, maximum) {
  const section = draft.sections[button.dataset.quick];
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-describedby', `${active ? 'hint' : 'quick-tip'}-${button.dataset.quick}`);
  button.textContent = active ? 'Stop snelinvoer' : 'Snelinvoer';
  const status = button.parentElement.querySelector('[role="status"]');
  if (maximum === undefined) delete button.dataset.maximum;
  else button.dataset.maximum = maximum;
  const prompt = maximum === undefined ? 'Kies het maximum' : `Maximum ${fmt(maximum)} · Kies de categorie`;
  status.textContent = active ? `Vraag ${section.questions.length + 1} · ${prompt} · Esc om te stoppen` : '';
  if (active) {
    button.focus({ preventScroll: true });
    button.parentElement.scrollIntoView({ block: 'nearest' });
  }
}
$('edit-sections').addEventListener('focusout', event => {
  if (event.target.matches('[data-quick][aria-pressed="true"]')) quickEntry(event.target, false);
});
$('edit-sections').onkeydown = event => {
  const button = event.target;
  if (!button.matches('[data-quick][aria-pressed="true"]') || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  if (key === 'escape' || key === 'backspace') {
    event.preventDefault();
    quickEntry(button, key === 'backspace');
    return;
  }
  if (key.length !== 1 || key === ' ') return;
  event.preventDefault();
  if (event.repeat) return;
  const isMaximum = maxKeys.includes(key);
  if (isMaximum && draft.sections[button.dataset.quick].useCategories) return quickEntry(button, true, KEY_SCORES[key]);
  const category = isMaximum ? '' : draft.categories[categoryKeys.indexOf(key)];
  if (!isMaximum && (!category || !button.dataset.maximum)) return;
  const index = button.dataset.quick;
  draft.sections[index].questions.push({ id: uid(), max: isMaximum ? KEY_SCORES[key] : Number(button.dataset.maximum), category });
  renderEditor();
  quickEntry($('edit-sections').querySelector(`[data-quick="${index}"]`), true);
};
$('edit-sections').onclick = event => {
  const b = event.target.closest('button'); if (!b) return;
  if (b.dataset.quick !== undefined) return quickEntry(b, b.getAttribute('aria-pressed') !== 'true');
  if (b.dataset.addQ !== undefined) {
    const s = draft.sections[Number(b.dataset.addQ)];
    s.questions.push({ id: uid(), max: 3, category: s.useCategories ? s.questions.at(-1)?.category ?? '' : '' });
  } else if (b.dataset.removeQ !== undefined) {
    const s = draft.sections[Number(b.dataset.section)], q = s.questions[Number(b.dataset.removeQ)];
    if (Object.values(draft.scores).some(scores => Object.hasOwn(scores, q.id)) && !confirm('Deze vraag heeft scores. Wil je de vraag en die scores verwijderen?')) return;
    removeQuestionScores([q.id]); s.questions.splice(Number(b.dataset.removeQ), 1); cleanCategoryMaxima(s);
  } else if (b.dataset.removeSection !== undefined) {
    const s = draft.sections[Number(b.dataset.removeSection)];
    if ((s.questions.length || s.mode === 'mistakes') && !confirm('Wil je dit onderdeel, alle vragen en bijbehorende scores verwijderen?')) return;
    removeQuestionScores([s.id, ...s.questions.map(q => q.id)]); draft.sections.splice(Number(b.dataset.removeSection), 1);
  }
  renderEditor();
};
$('exam-form').onsubmit = event => {
  event.preventDefault(); draft.name = $('edit-name').value.trim();
  if ($('category-name').value.trim() && !commitCategory()) return;
  for (const s of draft.sections) {
    s.name = s.name.trim();
    if (s.abbreviation) s.abbreviation = s.abbreviation.trim();
  }
  try {
    if (!draft.sections.length) throw new Error('Voeg minstens één onderdeel toe.');
    const saved = structuredClone(draft);
    for (const section of saved.sections) {
      if (section.useCategories) continue;
      delete section.categoryMaxima;
      for (const question of section.questions) question.category = '';
    }
    validateExam(saved);
    const index = db.exams.findIndex(e => e.id === saved.id);
    if (index < 0) db.exams.push(saved);
    else db.exams[index] = saved;
    db.selected = saved.id;
    history = []; questionIndex = 0; persist(); $('editor').close(); render(); focusMistakes();
    notice('Vragen opgeslagen. Selecteer een leerling en begin met nakijken.');
  }
  catch (error) { $('editor-error').textContent = error.message; }
};
$('export').onclick = () => {
  $('copy-setup').hidden = demo;
  $('export-name').textContent = exam().name;
  $('export-scope').textContent = $('class').value === 'all' ? 'Alle klassen in de groep.' : `Alleen klas ${classLabel()}.`;
  $('excel').disabled = !students.length;
  $('export-comments').disabled = !students.length || !exam().comments?.templates.length;
  $('comments-scope').textContent = $('export-comments').disabled
    ? 'Kies eerst leerlingen en bewaar een tekst via Klasoverzicht → Vakcommentaar.'
    : $('export-scope').textContent;
  $('excel-scope').textContent = `${$('export-scope').textContent} ${$('show-categories').checked ? 'Met' : 'Zonder'} subcategorieën.`;
  $('export-dialog').showModal();
};
$('export-comments').onclick = () => {
  try {
    download(`${exam().name}-${classLabel()}-vakcommentaar.xlsx`, commentWorkbook(exam(), students),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } catch (error) { notice(error.message, true); }
};
$('excel').onclick = () => {
  try {
    download(`${exam().name}-${classLabel()}-klasoverzicht.xlsx`, classWorkbook(classOverviewData()),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } catch (error) { notice(error.message, true); }
};
function examSetup({ id, name, categories, sections, comments }) {
  return {
    id, name, categories, scores: {},
    comments: comments && { templates: comments.templates, defaultId: comments.defaultId, choices: {} },
    sections: sections.map(({ id, name, abbreviation, date, mode, useCategories, maxScore, categoryMaxima, questions }) => ({
      id, name, abbreviation, date, mode, useCategories, maxScore, categoryMaxima,
      questions: questions.map(({ id, max, category }) => ({ id, max, category }))
    }))
  };
}
$('backup-setup').onclick = () => {
  const setup = examSetup(exam());
  download(`${setup.name}-examenopbouw.json`, JSON.stringify({ version: 1, setupOnly: true, exam: setup }, null, 2), 'application/json');
};
$('copy-setup').onclick = () => {
  if (demo || !exam() || !contextKey) return;
  const dialog = $('copy-dialog'), course = $('copy-course'), report = $('copy-report');
  const confirm = $('copy-confirm'), cancel = $('copy-cancel'), status = $('copy-status');
  const setup = structuredClone(examSetup(exam()));
  const school = origin, sourceReport = selectedReport().id;
  const courseKey = o => [o.modelID, o.groupID, o.courseID].join(':');
  const current = courseKey(chosen), destinations = new Map();
  for (const entry of options) {
    const id = courseKey(entry);
    if (!destinations.has(id)) destinations.set(id, []);
    destinations.get(id).push(entry);
  }
  const choices = [...destinations].map(([id, entries]) => {
    const first = entries[0];
    const names = [...new Set(entries.map(o => o.className))].sort(classOrder.compare);
    return { id, name: [first.year, first.direction, names.join(', '), first.course].join(' · ') };
  }).sort((a, b) => classOrder.compare(a.name, b.name));
  select('copy-course', choices, current);
  $('copy-source').textContent = `${setup.name} · Onderdelen: ${setup.sections.length} · Sjablonen: ${setup.comments?.templates.length ?? 0}`;
  report.onchange = () => { confirm.disabled = !report.value; };
  async function loadTargets() {
    const target = course.value;
    confirm.disabled = report.disabled = true;
    report.replaceChildren();
    status.textContent = 'Rapporten laden…';
    const active = () => dialog.open && course.onchange === loadTargets && course.value === target;
    try {
      let available = reports;
      if (target !== current) {
        const byId = new Map(), owners = new Set();
        for (const entry of destinations.get(target)) {
          if (owners.has(entry.ownerID)) continue;
          owners.add(entry.ownerID);
          const result = await rpc('init', [[entry.courseID], [entry.ownerID], teacher, [entry.modelID, entry.groupID], 0, 0], school);
          if (!active()) return;
          for (const r of reportOptions(result)) byId.set(r.id, r);
        }
        available = [...byId.values()];
      }
      const targets = available.filter(r => target !== current || r.id !== sourceReport);
      report.replaceChildren(new Option('Kies een rapport of periode', ''), ...targets.map(r => new Option(r.name, r.id)));
      report.disabled = !targets.length;
      status.textContent = targets.length ? '' : 'Geen ander rapport beschikbaar. Kies een andere groep of een ander vak.';
    } catch (error) {
      if (active()) status.textContent = error.message;
    }
  }
  course.onchange = loadTargets;
  cancel.onclick = () => dialog.close();
  dialog.oncancel = event => { if (cancel.disabled) event.preventDefault(); };
  confirm.onclick = async () => {
    if (confirm.disabled || !report.value || (course.value === current && report.value === sourceReport)) return;
    confirm.disabled = cancel.disabled = course.disabled = report.disabled = true;
    try {
      const { key, stored } = await readReportStore(destinations.get(course.value), report.value);
      const destination = stored ?? { exams: [] };
      const copy = validateExam({ ...setup, id: uid() });
      let suffix = 2;
      while (destination.exams.some(e => e.name === copy.name)) copy.name = `${setup.name} (${suffix++})`;
      destination.exams.push(copy);
      destination.selected = copy.id;
      await chrome.storage.local.set({ [key]: destination });
      dialog.close();
      notice(`“${copy.name}” zonder scores gekopieerd naar ${course.selectedOptions[0].textContent} · ${report.selectedOptions[0].textContent}.`);
    } catch (error) {
      status.textContent = 'Kopiëren mislukt. ' + error.message;
    } finally {
      confirm.disabled = cancel.disabled = course.disabled = report.disabled = false;
    }
  };
  $('export-dialog').close();
  dialog.showModal();
  loadTargets();
};
$('backup').onclick = () => download(`${exam().name}.json`, JSON.stringify({ version: 1, contextKey, exam: exam() }, null, 2), 'application/json');
$('csv').onclick = () => download(`${exam().name}-${classLabel()}.csv`, csvExport(exam(), students.map(s => ({ ...s, name: studentLabel(s) }))), 'text/csv;charset=utf-8');
$('import').onchange = event => run(async () => {
  const file = event.target.files[0]; event.target.value = ''; if (!file) return;
  $('import-dialog').close();
  if (!contextKey) throw new Error('Selecteer eerst een klas en rapport.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Dit bestand is te groot (maximaal 5 MB).');
  const data = JSON.parse(await file.text());
  if (data.version !== 1) throw new Error('Onbekende back-upversie.');
  const imported = validateExam(data.exam);
  // Import always makes a separate exam, preserving all existing work.
  imported.id = uid(); imported.name += ' (import)';
  const sameContext = !data.setupOnly && (data.contextKey === contextKey || legacyKeys.includes(data.contextKey));
  if (!sameContext) {
    imported.scores = {};
    if (imported.comments) imported.comments.choices = {};
  }
  db.exams.push(imported); db.selected = imported.id; history = []; questionIndex = 0; persist(); render();
  const setupLabel = imported.comments?.templates.length ? 'Examenopbouw en vakcommentaar' : 'Examenopbouw';
  if (data.setupOnly) notice(`${setupLabel} als apart examen geïmporteerd, zonder scores.`);
  else if (sameContext) notice('Back-up als apart examen geïmporteerd, inclusief scores.');
  else notice(`${setupLabel} als apart examen geïmporteerd. Scores zijn niet overgenomen.`, 'warning');
});
const footerHint = document.querySelector('.footer-hint'), normalHint = footerHint.textContent;
function showShortcuts(mistakes) {
  const keys = mistakes ? maxKeys : Object.keys(KEY_SCORES);
  $('shortcuts').innerHTML = keys.map(key => `<span class="shortcut"><kbd>${key}</kbd>${mistakes ? '−' : ''}${fmt(KEY_SCORES[key])}</span>`).join('')
    + '<span class="shortcut"><kbd>x</kbd>Volgende leerling</span>';
  footerHint.textContent = mistakes ? 'Getal + Enter aftrekken · ↑ ↓ navigeren · Tab of spatie afronden · Ctrl+Z ongedaan' : normalHint;
}
showShortcuts(false);
document.addEventListener('keydown', event => {
  if (viewingClass) return;
  if (event.isComposing || event.repeat || busy || document.querySelector('dialog[open]') || !exam() || !studentId || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); undo(); return; }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const items = scoringItems(exam()), active = items[questionIndex];
  if (!event.shiftKey && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    const next = questionIndex + (event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1);
    if (!items[next]) return;
    questionIndex = next;
    render();
    scrollQuestion();
    return;
  }
  const key = event.key.toLowerCase();
  if (active?.mode === 'mistakes' && !event.shiftKey) {
    if (maxKeys.includes(key)) {
      event.preventDefault();
      return countMistakes(active, KEY_SCORES[key]);
    }
    if (['Tab', ' '].includes(event.key) && (event.target === document.body || event.target.closest('.question.active'))) {
      event.preventDefault();
      return countMistakes(active);
    }
  }
  // AZERTY keyboards use Shift for the number row.
  if (active && /^[0-9.,]$/.test(event.key)) {
    event.preventDefault();
    const digit = event.key === '.' ? ',' : event.key;
    if (digit === ',' && pendingScore.includes(',')) return;
    previewScore(pendingScore + (!pendingScore && digit === ',' ? '0,' : digit));
    return;
  }
  if (event.shiftKey) return;
  if (pendingScore && ['Enter', 'Backspace', 'Delete', 'Escape'].includes(event.key)) {
    event.preventDefault();
    if (event.key === 'Enter') {
      const value = Number(pendingScore.replace(',', '.'));
      if (active?.mode === 'mistakes') countMistakes(active, value);
      else recordScore(value);
    } else previewScore(event.key === 'Backspace' ? pendingScore.slice(0, -1) : '');
    return;
  }
  if (active?.mode !== 'mistakes' && Object.hasOwn(KEY_SCORES, key)) { event.preventDefault(); recordScore(KEY_SCORES[key]); }
  else if (key === 'x') { event.preventDefault(); navigateStudent(1); }
  else if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); clearScore(); }
});
render();
if (params.has('demo')) run(demoMode);
else if (params.has('source')) run(connect);
else notice('Open deze extensie vanuit je aangemelde Smartschool-tab.');
