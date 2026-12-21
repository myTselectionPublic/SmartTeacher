export const KEY_SCORES = Object.freeze({ h: 0.5, j: 1, k: 1.5, l: 2, m: 2.5, 'ù': 3, n: 0 });
export const uid = () => crypto.randomUUID();
const averageFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 1, useGrouping: false });
export const roundedAverage = value => value == null ? null : Number(averageFormat.format(value));
export const fmt = value => Number(value).toLocaleString('nl-BE', { maximumFractionDigits: 4 });
export function plainText(html) {
  if (typeof DOMParser !== 'undefined') return new DOMParser().parseFromString(String(html), 'text/html').body.textContent.trim();
  return String(html).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&#187;/g, '»').replace(/&amp;/g, '&').trim();
}
export function navigationOptions(result) {
  const options = new Map();
  function walk(nodes, parents = []) {
    for (const node of nodes ?? []) {
      const path = [...parents, plainText(node.raw ?? node.content ?? '')];
      for (const entry of node.data ?? []) {
        const d = entry.data;
        if (!d?.classID || !d.courseID || !d.groupID || !d.modelID || !d.ownerID) continue;
        const key = [d.modelID, d.groupID, d.classID, d.courseID, d.ownerID].join(':');
        const labels = node.crum?.path ? plainText(node.crum.path).split('»') : path;
        const item = { key, ...d, year: labels[0], direction: labels[1] ?? labels[0], className: labels[2] ?? labels.at(-1), course: plainText(entry.coursename ?? entry.content ?? '') };
        // Prefer a class leaf to the duplicate course links on its parent group.
        if (!options.has(key) || labels.length >= 3) options.set(key, item);
      }
      walk(node.children, path);
    }
  }
  walk(result?.navigation);
  return [...options.values()];
}
export function studentsFromInit(result, classID) {
  const table = result?.left_0;
  if (!table?.stream) throw new Error('Smartschool gaf geen herkenbare leerlingenlijst terug.');
  const rows = new Map(table.stream.filter(cell => String(cell.r).startsWith('pupil_')).map(cell => [String(cell.r), cell]));
  return (table.rowHeader?.sort ?? [...rows.keys()]).filter(id => rows.has(id) && String(id).split('_')[2] === String(classID))
    .map(id => ({ id: String(id), name: plainText(rows.get(id).v) }));
}
export function reportOptions(result) {
  const periods = result.periods ?? [];
  function matchingPeriod(report) {
    const normalize = value => plainText(value || '').toLowerCase().replace(/^rapport\s+/, '').trim();
    const explicit = report.periodID ?? report.periodId;
    if (explicit != null) return String(explicit);
    for (const field of ['fullname', 'name']) {
      const name = normalize(report[field]);
      if (!name) continue;
      const matches = periods.filter(p => normalize(p[field]) === name);
      if (matches.length === 1) return String(matches[0].id);
    }
  }
  return [
    ...periods.map(p => ({ id: `period:${p.id}`, rpcId: String(p.id), kind: 'period', name: `${p.fullname || p.name} · ${p.name} (periode)` })),
    ...(result.reports ?? []).map(p => ({ id: `report:${p.id}`, rpcId: String(p.id), periodId: matchingPeriod(p), kind: 'report', name: `${p.fullname || p.name} · ${p.name} (rapport)` }))
  ];
}
function evaluationScore(value) {
  // The raw attribute is authoritative, including when it is empty.
  const text = String(value ?? '');
  const attr = text.match(/\sraw\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const raw = attr && (attr[1] ?? attr[2] ?? attr[3]);
  const number = (raw ?? text.replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/gi, ' ')).trim();
  return /^\d+(?:[.,]\d+)?$/.test(number) ? Number(number.replace(',', '.')) : null;
}
function sameEvaluation(header, item) {
  return plainText(header.title ?? '').toLocaleLowerCase('nl') === item.name.toLocaleLowerCase('nl') &&
    String(header.date ?? '').slice(0, 10) === item.date;
}

export function evaluationPlan(exam, pupils, today, headers) {
  const plan = [];
  for (const section of exam.sections) {
    const item = { name: section.name.trim(), abbreviation: section.abbreviation || '', date: section.date || today,
      max: sectionTotals(exam, pupils[0].id, section).max, marks: [] };
    for (const pupil of pupils) {
      const t = sectionTotals(exam, pupil.id, section);
      if (t.count && t.answered === t.count && !t.pending && t.scored >= 0 && t.scored <= item.max)
        item.marks.push({ row: pupil.id, value: t.scored });
    }
    if (headers.some(h => sameEvaluation(h, item))) item.skip = 'Bestaat al';
    else if (!Number.isInteger(item.max) || item.max <= 0) item.skip = 'Kies een positief geheel maximum in Vragen instellen';
    else if (plan.some(p => p.name.toLowerCase() === item.name.toLowerCase() && p.date === item.date))
      throw new Error('Gebruik verschillende namen voor onderdelen op dezelfde datum.');
    plan.push(item);
  }
  return plan;
}

export async function sendEvaluations(items, context, rpc, progress, update = () => {}) {
  const { teacher, course, period, classes } = context;
  const path = [course.modelID, course.groupID];
  const read = async () => {
    const data = await rpc('getEvaluations', [period, teacher, [course.courseID], course.groupID, 0, path]);
    if (!Array.isArray(data?.head) || !Array.isArray(data.details?.stream) || Number(data.periodStatus ?? 0) !== 0)
      throw new Error('De periode is gesloten of kon niet worden gecontroleerd.');
    return data;
  };
  if (String(await rpc('getSessionUser', [])) !== String(teacher)) throw new Error('De aangemelde leerkracht is gewijzigd.');
  for (const item of items) {
    if (item.skip) continue;
    update(item.name);
    const before = await read();
    if (before.head.some(h => sameEvaluation(h, item))) throw new Error('Deze evaluatie bestaat inmiddels al.');
    const result = await rpc('saveEvaluation', [0, course.ownerID, teacher, course.courseID, course.course,
      item.name, item.abbreviation, period, item.date, String(item.max), '', '', 0, [], path, null, null, '', null, 1]);
    if (Number(result?.state) !== 1) throw new Error('Smartschool bevestigde de nieuwe evaluatie niet.');
    progress.created++;
    const after = await read();
    const matches = after.head.filter(h => sameEvaluation(h, item) && Number(h.evaltype) === 1 &&
      String(h.periodID) === String(period) && String(h.courseID) === String(course.courseID) &&
      Number(h.max) === item.max && Number(h.refID) > 0 && Number(h.public) === 0 &&
      !before.head.some(old => String(old.refID) === String(h.refID)));
    if (matches.length !== 1) throw new Error('De nieuwe evaluatie kon niet eenduidig worden herkend.');
    const column = String(matches[0].refID);
    // A group column can address a different evaluation and owner in each class.
    const targets = item.marks.map(({ row, value }) => {
      const cells = after.details.stream.filter(c => c.r === row && String(c.c) === column);
      const cell = cells[0], routing = cell?.p;
      if (cells.length !== 1 || !routing || Number(routing[0]) !== 1 || routing[1] == null || !(routing[2] > 0 && routing[3] > 0) ||
        !classes.some(c => String(c.classID) === row.split('_')[2] && String(c.ownerID) === String(routing[3])) ||
        !(cell.v === '' || /\sraw\s*=\s*(?:""|'')/i.test(cell.v)))
        throw new Error('Een leerling kon niet veilig aan een leeg scoreveld worden gekoppeld.');
      return [column, row, String(value), teacher, 0, 0, 0, String(routing[1]), path, String(routing[2]), String(routing[3])];
    });
    for (const args of targets) {
      const saved = await rpc('saveGrade', args);
      if (Number(saved?.savedState) !== 1) throw new Error('Smartschool bevestigde een score niet.');
      progress.saved++;
      update(item.name);
    }
  }
}

export function examFromEvaluations(result, name, periodId, courseId, roster = []) {
  if (!Array.isArray(result?.head)) throw new Error('Smartschool gaf geen leesbare lijst met evaluaties terug.');
  const exam = newExam();
  exam.name = name;
  const seen = new Set();
  const headings = [];
  for (const h of result.head) {
    if (!h || Number(h.evaltype) !== 1 || (h.formula && h.formula !== '0')) continue;
    if (h.periodID != null && String(h.periodID) !== String(periodId)) continue;
    if (h.courseID != null && String(h.courseID) !== String(courseId)) continue;
    const id = Number(h.evaluationID);
    if (id > 0 && seen.has(id)) continue;
    if (id > 0) seen.add(id);
    const title = plainText(h.title || '') || `Evaluatie ${exam.sections.length + 1}`;
    const maxScore = Number(String(h.max ?? '').replace(',', '.'));
    if (!Number.isFinite(maxScore) || maxScore <= 0 || !Number.isInteger(maxScore * 2))
      throw new Error(`Het maximum van “${title}” moet een positief veelvoud van 0,5 zijn. Er is geen examen aangemaakt.`);
    const date = String(h.date || '').split(/[T ]/)[0];
    exam.sections.push({
      id: uid(), name: title, abbreviation: plainText(h.short || h.abbreviation || h.abbr || h.shortname || ''),
      date: date === '0000-00-00' ? '' : date, maxScore, mode: 'mistakes', useCategories: false, questions: []
    });
    headings.push(h);
  }
  const pupils = new Set(roster.map(student => student.id));
  const cells = (result.details?.stream ?? []).filter(cell => pupils.has(cell?.r));
  const available = new Set(cells.map(cell => String(cell.c)));
  const columns = new Map();
  const matched = new Set();
  // Prefer reference IDs. Some gradebooks key the stream by evaluation or column ID instead.
  // Never rely on column order or give two sections the same score cell.
  for (const key of ['refID', 'evaluationID', 'colID']) {
    const candidates = new Map();
    for (const [i, h] of headings.entries()) {
      if (matched.has(i) || h[key] == null || h[key] === '') continue;
      const column = String(h[key]);
      if (!available.has(column) || columns.has(column)) continue;
      candidates.set(column, candidates.has(column) ? null : i);
    }
    for (const [column, i] of candidates) {
      if (i === null) continue;
      columns.set(column, exam.sections[i]);
      matched.add(i);
    }
  }
  for (const cell of cells) {
    const section = columns.get(String(cell.c));
    if (!section) continue;
    const score = evaluationScore(cell.v);
    if (score === null || score > section.maxScore) continue;
    const difference = Number((section.maxScore - score).toFixed(4));
    const scores = exam.scores[cell.r] ??= {};
    scores[section.id] = mistakeResult(section, difference ? [difference] : [], true);
  }
  return exam.sections.length ? validateExam(exam) : null;
}
export function questions(exam) { return exam.sections.flatMap(section => section.questions.map(q => ({ ...q, sectionId: section.id, sectionName: section.name }))); }
export function scoringItems(exam) {
  return exam.sections.flatMap(s => s.mode === 'mistakes' ? [s] : s.questions);
}
function validDeduction(amount) {
  return Number.isFinite(amount) && amount > 0 && Number(amount.toFixed(4)) === amount;
}
function mistakeResult(section, deductions, done) {
  const total = deductions.reduce((sum, amount) => sum + amount, 0);
  const deducted = Math.min(section.maxScore, Number(total.toFixed(4)));
  return { deductions, deducted, done };
}
export function recordMistakes(exam, studentId, section, deduction) {
  const done = deduction === undefined;
  if (!done && !validDeduction(deduction)) throw new Error('Gebruik een positieve aftrek met maximaal vier decimalen.');
  const scores = exam.scores[studentId] ??= {};
  const previous = scores[section.id]?.deductions ?? [];
  scores[section.id] = mistakeResult(section, done ? previous : [...previous, deduction], done);
}
export function removeMistake(exam, studentId, section, index) {
  const entry = exam.scores[studentId][section.id];
  const remaining = entry.deductions.filter((_, i) => i !== index);
  exam.scores[studentId][section.id] = mistakeResult(section, remaining, entry.done);
}
export function newExam() {
  return { id: uid(), name: 'Nieuw examen', categories: [], sections: [], scores: {} };
}
export function sectionCategories(section) {
  return [...new Set(section.questions.map(q => q.category).filter(Boolean))];
}
export function totals(exam, studentId, filter = () => true) {
  const list = questions(exam).filter(filter), scores = exam.scores[studentId] ?? {};
  return list.reduce((t, q) => {
    t.max += q.max;
    if (Object.hasOwn(scores, q.id)) { t.scored += scores[q.id]; t.answered++; }
    return t;
  }, { scored: 0, max: 0, answered: 0, count: list.length });
}
export function setScore(exam, studentId, questionId, value) {
  const q = questions(exam).find(q => q.id === questionId);
  if (!q) throw new Error('Selecteer eerst een vraag.');
  if (!Number.isFinite(value) || value < 0 || value > q.max) throw new Error(`Voer een score tussen 0 en ${fmt(q.max)} in.`);
  exam.scores[studentId] ??= {};
  exam.scores[studentId][questionId] = value;
}
export function convertedTotals(raw, maximum) {
  if (maximum === undefined) return raw;
  const scaled = raw.max ? raw.scored / raw.max * maximum : 0;
  const steps = scaled * 2;
  const scored = Math.max(0, Math.min(maximum, Math.ceil(steps - Number.EPSILON * Math.max(1, steps) * 8) / 2));
  return { ...raw, scored, max: maximum };
}
export function sectionTotals(exam, studentId, section) {
  if (section.mode === 'mistakes') {
    const entry = exam.scores[studentId]?.[section.id];
    return { scored: entry ? Number((section.maxScore - entry.deducted).toFixed(4)) : 0, max: section.maxScore,
      count: 1, answered: entry?.done ? 1 : 0, pending: !!entry && !entry.done };
  }
  return convertedTotals(totals(exam, studentId, q => q.sectionId === section.id), section.maxScore);
}
export function categoryTotals(exam, studentId, category, section) {
  if (!section) return exam.sections.reduce((sum, s) => {
    const t = categoryTotals(exam, studentId, category, s);
    return { scored: sum.scored + t.scored, max: sum.max + t.max, answered: sum.answered + t.answered, count: sum.count + t.count };
  }, { scored: 0, max: 0, answered: 0, count: 0 });
  const raw = totals(exam, studentId, q => q.sectionId === section.id && q.category === category);
  const maximum = Object.hasOwn(section.categoryMaxima ?? {}, category) ? section.categoryMaxima[category] : undefined;
  return raw.count ? convertedTotals(raw, maximum) : raw;
}
export function examTotals(exam, studentId) {
  return exam.sections.reduce((sum, section) => {
    const t = sectionTotals(exam, studentId, section);
    if (t.pending) sum.pending = true;
    return { ...sum, scored: sum.scored + t.scored, max: sum.max + t.max, answered: sum.answered + t.answered, count: sum.count + t.count };
  }, { scored: 0, max: 0, answered: 0, count: 0 });
}
export function isCompletedScore(score) {
  return score.count > 0 && score.answered === score.count;
}
function completedScores(results) {
  return results.filter(isCompletedScore).map(t => t.scored).sort((a, b) => a - b);
}
export function boxPlotStats(results) {
  const values = completedScores(results);
  if (!values.length) return null;
  // Inclusive quartiles, interpolated between adjacent sorted scores.
  const quantile = fraction => {
    const position = (values.length - 1) * fraction;
    const left = Math.floor(position);
    return values[left] + (values[Math.ceil(position)] - values[left]) * (position - left);
  };
  const q1 = quantile(0.25), q3 = quantile(0.75), fence = 1.5 * (q3 - q1);
  const low = values.find(v => v >= q1 - fence);
  const high = values.findLast(v => v <= q3 + fence);
  return { values, low, q1, median: quantile(0.5), q3, high };
}
export function classStats(results) {
  const values = completedScores(results);
  const count = values.length;
  if (!count) return { count, average: null, median: null };
  const mid = Math.floor(count / 2);
  return {
    count,
    average: values.reduce((sum, score) => sum + score, 0) / count,
    median: count % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2
  };
}
function validateMaximum(value) {
  if (value !== undefined && (!Number.isFinite(value) || value <= 0 || !Number.isInteger(value * 2))) throw new Error('Gebruik voor het omgerekende maximum een positief veelvoud van 0,5.');
}
export function commentFields(exam) {
  const fields = [{ token: '{{Voornaam}}' }];
  exam.sections.forEach((s, i) => {
    const prefix = `${i + 1}. ${s.name}`;
    function add(label, category) {
      for (const [key, title] of [['scored', 'Score'], ['max', 'Maximum']]) {
        fields.push({ token: `{{${title} · ${label}}}`, sectionId: s.id, category, key });
      }
    }
    add(prefix);
    for (const category of sectionCategories(s)) add(`${prefix} / ${category}`, category);
  });
  fields.push({ token: '{{Totaalscore}}', key: 'scored' }, { token: '{{Totaalmaximum}}', key: 'max' });
  return fields;
}

export function selectedComment(data) {
  if (!data) return;
  return data.templates.find(t => t.id === data.defaultId);
}
export function previewComment(exam, student, template) {
  const fields = new Map(template.fields.map(field => [field.token, field]));
  let incomplete = false;
  const text = template.body.replace(/\{\{[^{}]+\}\}/g, token => {
    if (token === '{{Voornaam}}') {
      const name = student.name.replace(/^\d+\.\s*/, '').trim();
      return name.includes(',') ? name.slice(name.indexOf(',') + 1).trim() : name.split(/\s+/)[0];
    }
    const field = fields.get(token);
    if (field) {
      const section = exam.sections.find(s => s.id === field.sectionId);
      const t = field.sectionId === undefined ? examTotals(exam, student.id)
        : !section ? null
        : field.category === undefined ? sectionTotals(exam, student.id, section)
        : categoryTotals(exam, student.id, field.category, section);
      if (t?.count && (field.key === 'max' || t.answered === t.count)) return fmt(t[field.key]);
    }
    incomplete = true;
    return token;
  });
  return { text, incomplete };
}
export function validateExam(exam) {
  if (!exam || typeof exam.name !== 'string' || !exam.name.trim() || !Array.isArray(exam.sections) || !exam.sections.length || !exam.scores || typeof exam.scores !== 'object' || Array.isArray(exam.scores)) throw new Error('Ongeldig examenbestand.');
  // Legacy backups stored category names on individual questions only.
  const legacy = exam.categories === undefined;
  const categories = legacy ? [] : exam.categories;
  if (!Array.isArray(categories) || categories.some(c => typeof c !== 'string' || !c.trim()) || new Set(categories).size !== categories.length) throw new Error('Controleer de categorienamen.');
  const ids = new Set(), qs = new Map();
  for (const section of exam.sections) {
    if (!section || typeof section.id !== 'string' || ids.has(section.id) || typeof section.name !== 'string' || !section.name.trim() || !Array.isArray(section.questions)) throw new Error('Ongeldig onderdeel.');
    ids.add(section.id);
    if (section.abbreviation !== undefined && typeof section.abbreviation !== 'string') throw new Error('Controleer de afkorting van het onderdeel.');
    validateMaximum(section.maxScore);
    if (section.useCategories !== undefined && typeof section.useCategories !== 'boolean')
      throw new Error('Controleer de instelling voor subcategorieën.');
    if (section.mode === 'mistakes') {
      if (section.useCategories) throw new Error('Fouten tellen gebruikt geen subcategorieën.');
      if (section.maxScore === undefined || section.questions.length) throw new Error('Fouten tellen vereist een onderdeelmaximum zonder vragen.');
      qs.set(section.id, section);
    } else {
      if (section.mode !== undefined && section.mode !== 'questions') throw new Error('Onbekende telwijze.');
      if (section.maxScore !== undefined && !section.questions.length) throw new Error('Voeg vragen toe voordat je een onderdeelmaximum instelt.');
    }
    if (section.categoryMaxima !== undefined) {
      if (!section.categoryMaxima || typeof section.categoryMaxima !== 'object' || Array.isArray(section.categoryMaxima)) throw new Error('Ongeldige categoriemaxima.');
      for (const [category, maximum] of Object.entries(section.categoryMaxima)) {
        if (!section.questions.some(q => q?.category === category)) throw new Error('Stel alleen een maximum in voor categorieën met vragen in dit onderdeel.');
        validateMaximum(maximum);
      }
    }
    if (section.date !== undefined && section.date !== '' && (typeof section.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(section.date) || !Number.isFinite(Date.parse(section.date)) || new Date(section.date).toISOString().slice(0, 10) !== section.date)) throw new Error('Kies een geldige datum voor elk onderdeel.');
    for (const q of section.questions) {
      if (!q || typeof q.id !== 'string' || ids.has(q.id) || !Number.isFinite(q.max) || q.max <= 0) throw new Error('Elke vraag heeft een unieke code en positief maximum nodig.');
      if (q.category === undefined) q.category = '';
      if (section.useCategories && !q.category) throw new Error('Kies voor elke vraag in dit onderdeel een subcategorie.');
      if (section.useCategories === false && q.category) throw new Error('Dit onderdeel gebruikt geen subcategorieën.');
      if (typeof q.category !== 'string' || (q.category && !q.category.trim())) throw new Error('Ongeldige categorie.');
      if (legacy && q.category && !categories.includes(q.category)) categories.push(q.category);
      if (q.category && !categories.includes(q.category)) throw new Error('Kies een categorie uit dit examen of laat de categorie leeg.');
      delete q.label;
      ids.add(q.id); qs.set(q.id, q);
    }
  }
  if (!qs.size) throw new Error('Voeg minstens één vraag toe of kies Fouten tellen.');
  for (const scores of Object.values(exam.scores)) {
    if (!scores || typeof scores !== 'object' || Array.isArray(scores)) throw new Error('Ongeldige scores.');
    for (const [id, value] of Object.entries(scores)) {
      const item = qs.get(id);
      if (item?.mode === 'mistakes') {
        if (typeof value?.done !== 'boolean' || (value.deducted !== 0 && !validDeduction(value.deducted)) ||
            value.deducted > item.maxScore) throw new Error('Controleer de aftrek en het maximum van het onderdeel.');
        // Earlier backups only retained the cumulative amount.
        const amounts = value.deductions === undefined ? (value.deducted ? [value.deducted] : []) : value.deductions;
        if (!Array.isArray(amounts) || amounts.some(n => !validDeduction(n)))
          throw new Error('Ongeldige aftrek per fout.');
        scores[id] = mistakeResult(item, amounts, value.done);
      } else if (!item || !Number.isFinite(value) || value < 0 || value > item.max) throw new Error('Een bestaande score past niet binnen het nieuwe vraagmaximum.');
    }
  }
  if (exam.comments !== undefined) {
    const c = exam.comments;
    if (!c || !Array.isArray(c.templates) || !c.choices || typeof c.choices !== 'object' ||
      c.templates.some(t => !t || typeof t.id !== 'string' || typeof t.name !== 'string' || typeof t.body !== 'string' ||
        !Array.isArray(t.fields) || t.fields.some(f => !f || typeof f.token !== 'string' || !['scored', 'max'].includes(f.key))))
      throw new Error('Ongeldig vakcommentaar.');
  }
  exam.categories = categories;
  return exam;
}
export function csvExport(exam, students) {
  const qs = scoringItems(exam);
  const categoryGroups = exam.sections.flatMap(section => sectionCategories(section).map(category => ({ section, category })));
  const row = cells => cells.map(v => `"${String(v).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""')}"`).join(';');
  const headers = ['Leerling', ...exam.sections.flatMap(s => s.mode === 'mistakes' ? [`Aftrek: ${s.name}`] : s.questions.map((q, i) => `${s.name} / ${i + 1} (/${fmt(q.max)})`)),
    ...exam.sections.flatMap(s => [`Onderdeel: ${s.name}`, `Maximum onderdeel: ${s.name}`, `Datum: ${s.name}`]),
    ...categoryGroups.flatMap(({ section, category }) => [`Categorie: ${section.name} / ${category}`, `Maximum categorie: ${section.name} / ${category}`]), 'Totaal', 'Maximum', 'Beantwoord', 'Status'];
  const result = [row(headers)];
  for (const student of students) {
    const t = examTotals(exam, student.id);
    result.push(row([student.name, ...qs.map(q => {
      const value = exam.scores[student.id]?.[q.id];
      return value === undefined ? '' : fmt(q.mode === 'mistakes' ? value.deducted : value);
    }),
      ...exam.sections.flatMap(s => { const subtotal = sectionTotals(exam, student.id, s); return [fmt(subtotal.scored), fmt(subtotal.max), s.date ?? '']; }),
      ...categoryGroups.flatMap(({ section, category }) => { const subtotal = categoryTotals(exam, student.id, category, section); return [fmt(subtotal.scored), fmt(subtotal.max)]; }), fmt(t.scored), fmt(t.max), `${t.answered}/${t.count}`, t.answered === t.count ? 'Volledig' : 'Onvolledig']));
  }
  return '\uFEFF' + result.join('\r\n');
}
