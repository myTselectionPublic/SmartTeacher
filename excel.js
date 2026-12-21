import { fmt, roundedAverage, previewComment, selectedComment } from './core.js';

// Uncompressed ZIP entries keep the downloadable workbook entirely local.
function zip(files) {
  const encoder = new TextEncoder(), parts = [], directory = [];
  let offset = 0, size = 0;
  function header(length, signature) {
    const view = new DataView(new ArrayBuffer(length));
    view.setUint32(0, signature, true);
    return view;
  }
  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path), bytes = encoder.encode(content);
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const local = header(30, 0x04034b50), central = header(46, 0x02014b50);
    local.setUint16(4, 20, true);
    local.setUint16(12, 33, true); // 1980-01-01
    local.setUint32(14, ~crc, true);
    local.setUint32(18, bytes.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, name.length, true);
    central.setUint16(4, 20, true);
    new Uint8Array(central.buffer).set(new Uint8Array(local.buffer, 4), 6);
    central.setUint32(42, offset, true);
    parts.push(local, name, bytes);
    directory.push(central, name);
    offset += 30 + name.length + bytes.length;
    size += 46 + name.length;
  }
  const end = header(22, 0x06054b50);
  end.setUint16(8, directory.length / 2, true);
  end.setUint16(10, directory.length / 2, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end]);
}

const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xml = value => String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function column(n) {
  let name = '';
  for (; n; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + (n - 1) % 26) + name;
  return name;
}

const styles = `<styleSheet xmlns="${ns}">
  <fonts count="4">${[10, 10, 14, 10].map((size, i) => `<font>${i ? '<b/>' : ''}<sz val="${size}"/><color rgb="${i === 3 ? 'FFBC2537' : i ? 'FF0067AD' : 'FF262626'}"/><name val="Segoe UI"/></font>`).join('')}</fonts>
  <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
  ${['DCEEFF','EDF5FC','F2F8FF'].map(rgb => `<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
  <borders count="2"><border/><border><bottom style="thin"><color rgb="FFD3D9DF"/></bottom></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="12">${[[0,0,'left'],[2,0,'left'],[1,2,'center'],[1,3,'left'],[0,0,'right'],[1,4,'right'],[1,2,'right'],[1,2,'left'],[0,0,'center'],[3,0,'center'],[1,4,'center'],[1,3,'center']].map(([font,fill,align]) =>
    `<xf numFmtId="0" fontId="${font}" fillId="${fill}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center" wrapText="1"/></xf>`).join('')}</cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

function worksheet(width) {
  const last = column(width);
  if (width > 16384) throw new Error('Te veel kolommen voor Excel. Verberg de subcategorieën en probeer opnieuw.');
  const lines = [], merges = [];
  function row(height, cells) {
    const r = lines.length + 1;
    const data = cells.map(([c, value, style, formula]) => {
      const ref = column(c) + r;
      const body = typeof value === 'number'
        ? `t="n">${formula ? `<f>${formula}</f>` : ''}<v>${value}</v>`
        : `t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is>`;
      return `<c r="${ref}" s="${style}" ${body}</c>`;
    });
    lines.push(`<row r="${r}" ht="${height}" customHeight="1">${data.join('')}</row>`);
  }
  function banner(text, style, height) {
    row(height, [[1, text, style]]);
    merges.push(`A${lines.length}:${last}${lines.length}`);
  }
  return { lines, merges, row, banner, last };
}

export function commentWorkbook(exam, students) {
  const widths = [16, 32, 24, 24, 80];
  const { lines, merges, row, banner } = worksheet(widths.length);
  banner('Vakcommentaar', 1, 26);
  banner(exam.name, 0, 25);
  row(24, ['Klas', 'Leerling', 'Gekozen tekst', 'Status', 'Vakcommentaar'].map((label, i) => [i + 1, label, 7]));
  for (const student of students) {
    const template = selectedComment(exam.comments);
    const result = template && previewComment(exam, student, template);
    const status = !result ? 'Geen tekst gekozen' : result.incomplete ? 'Onvolledig' : 'Klaar';
    const text = result && !result.incomplete ? result.text : '';
    if (text.length > 32767) throw new Error('Een vakcommentaar is te lang voor één Excel-cel (maximaal 32.767 tekens).');
    const lineCount = text.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 68)), 0);
    row(Math.min(409, Math.max(32, 16 * lineCount + 10)), [
      [1, student.className, 0], [2, student.name, 0], [3, template?.name ?? '', 0],
      [4, status, 3], [5, text, 0]
    ]);
  }
  return workbook('Vakcommentaar', lines, merges, 3, widths);
}

export function classWorkbook({ detailed, groups, columns, rows, classes, stats, context, grouped }) {
  const { lines, merges, row, banner, last } = worksheet(columns.length + 1);
  const width = columns.length + 1;
  banner('Klasoverzicht', 1, 26);
  banner(context, 0, 30);
  const title = i => `${columns[i].name}\n/ ${fmt(rows[0].scores[i].max)}`;
  if (detailed) {
    const top = [[1, 'Leerling', 3]];
    let c = 2;
    for (const group of groups) {
      top.push([c, group.label, 2]);
      if (group.categories.length) merges.push(`${column(c)}3:${column(c + group.categories.length)}3`);
      c += group.categories.length + 1;
    }
    top.push([width, title(columns.length - 1), 2]);
    merges.push('A3:A4', `${last}3:${last}4`);
    row(32, top);
    row(46, columns.slice(0, -1).map((_, i) => [i + 2, title(i), 2]));
  } else row(46, [[1, 'Leerling', 3], ...columns.map((_, i) => [i + 2, title(i), 2])]);
  const frozen = lines.length;
  for (const group of classes.values()) {
    if (grouped) banner(group[0].student.className, 3, 21);
    for (const { student, scores } of group) {
      row(28, [[1, student.name, 0], ...scores.map((s, i) => {
        // Only completed results are numeric so Excel ignores provisional and missing scores.
        const value = !s.answered && !s.pending ? '—' : s.answered < s.count ? fmt(s.scored) + '*' : s.scored;
        return [i + 2, value, columns[i].subtotal || i === columns.length - 1 ? 5 : 4];
      })]);
    }
  }
  const end = lines.length;
  for (const [label, key, fn] of [['Gemiddelde','average','AVERAGE'], ['Mediaan','median','MEDIAN']]) {
    row(23, [[1, label, 7], ...stats.map((s, i) => {
      const col = column(i + 2), range = `${col}${frozen + 1}:${col}${end}`;
      const average = key === 'average';
      return [i + 2, (average ? roundedAverage(s[key]) : s[key]) ?? '—', 6, `ROUND(${fn}(${range}),${average ? 1 : 4})`];
    })]);
  }
  row(23, [[1, 'Volledig nagekeken', 7], ...stats.map((s, i) => [i + 2, `${s.count} / ${rows.length}`, 6])]);
  banner('— Geen score ingevoerd · * Voorlopige score. Gemiddelde en mediaan tellen per kolom alleen volledig nagekeken resultaten mee.', 0, 42);
  return workbook('Klasoverzicht', lines, merges, frozen, [36, ...columns.map(() => 19)]);
}

export function councilWorkbook(tables, report) {
  const used = new Set(['history']);
  return sheetsWorkbook(tables.map(({ className, columns, groups, pupils, summaries }) => {
    const base = className.replace(/[\\/?*\[\]:]/g, ' ').trim().replace(/^'+|'+$/g, '') || 'Klas';
    let name = base.slice(0, 31).trimEnd().replace(/'+$/, '');
    for (let i = 2; used.has(name.toLowerCase()); i++) {
      const suffix = ' (' + i + ')';
      name = base.slice(0, 31 - suffix.length) + suffix;
    }
    used.add(name.toLowerCase());
    const { row, banner, lines, merges } = worksheet(columns.length + 1);
    banner('Klasoverzicht · Alle vakken', 1, 26);
    banner(className + ' · ' + report, 0, 28);
    const headers = [[1, 'Leerling', 3]], widths = [42];
    merges.push('A3:A4');
    let c = 2;
    for (const { title, span } of groups) {
      headers.push([c, title, 2]);
      if (span > 1) merges.push(column(c) + '3:' + column(c + span - 1) + '3');
      for (let i = 0; i < span; i++) widths.push(Math.max(10, Math.ceil(title.length / (span * 2)) + 3, columns[c + i - 2].name.length + 2));
      c += span;
    }
    row(40, headers);
    row(24, columns.map(({ name }, i) => [i + 2, name, 11]));
    function scoresRow(person, summary) {
      row(person.name.length > 35 ? 36 : 22, [[1, person.name, summary ? 7 : 0], ...columns.map(({ key }, i) => {
        const score = person.scores[key], text = score?.text || '—';
        const value = /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : text;
        return [i + 2, value, summary ? 10 : score?.low ? 9 : 8];
      })]);
    }
    pupils.forEach(person => scoresRow(person, false));
    summaries.forEach(person => scoresRow(person, true));
    return { name, lines, merges, frozen: 4, widths };
  }));
}

function workbook(name, lines, merges, frozen, widths) {
  return sheetsWorkbook([{ name, lines, merges, frozen, widths }]);
}
function sheetsWorkbook(sheets) {
  const files = {};
  const paths = sheets.map(({ lines, merges, frozen, widths }, i) => {
    const path = 'worksheets/sheet' + (i + 1) + '.xml';
    files['xl/' + path] = `<worksheet xmlns="${ns}">
    <sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="1" ySplit="${frozen}" topLeftCell="B${frozen + 1}" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>
    <cols>${widths.map((w, i) => `<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>
    <sheetData>${lines.join('')}</sheetData>
    <mergeCells count="${merges.length}">${merges.map(ref => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>
    <pageSetup orientation="landscape"/>
  </worksheet>`;
    return path;
  });
  const relationships = entries => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map(([type, target], i) =>
    `<Relationship Id="rId${i + 1}" Type="${rel}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
  return zip({
    '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
      <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
      ${paths.map(path => `<Override PartName="/xl/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
    </Types>`,
    '_rels/.rels': relationships([['officeDocument','xl/workbook.xml']]),
    'xl/workbook.xml': `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${sheets.map(({ name }, i) => `<sheet name="${xml(name).replaceAll('"', '&quot;')}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relationships([...paths.map(path => ['worksheet', path]), ['styles','styles.xml']]),
    'xl/styles.xml': styles,
    ...files
  });
}
