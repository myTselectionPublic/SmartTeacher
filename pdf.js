// A3 landscape. Render with Chrome's fonts so pupil names need no external font service.
const width = 1190, height = 842, margin = 28, nameWidth = 210;
const available = width - 2 * margin - nameWidth;
function bands(groups) {
  const result = [];
  let count = 0, start = 0, headers = [];
  function flush() {
    result.push({ start, count, headers });
    start += count;
    count = 0;
    headers = [];
  }
  for (const { title, span } of groups) {
    let remaining = span;
    while (remaining) {
      if (count && count + remaining > 21) flush();
      const size = Math.min(21, remaining);
      headers.push({ title, span: size });
      count += size;
      remaining -= size;
    }
  }
  if (count) flush();
  return result;
}

function drawPage(ctx, table, report, band, pupils, last, page) {
  const { columns, className, summaries } = table;
  const cols = columns.slice(band.start, band.start + band.count);
  const step = available / cols.length;
  const blue = '#0067ad', ink = '#262626';
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = blue;
  ctx.font = 'bold 16px "Segoe UI", sans-serif';
  ctx.fillText('Klasoverzicht · Alle vakken', margin, 30);
  ctx.font = 'bold 12px "Segoe UI", sans-serif';
  ctx.fillStyle = ink;
  ctx.fillText(className + ' · ' + report, margin, 52, width - 290);
  ctx.textAlign = 'right';
  ctx.fillText(`Kolommen ${band.start + 1}–${band.start + band.count} van ${columns.length}   ·   ${page}`, width - margin, 52);
  ctx.textAlign = 'left';
  let y = 70;
  function cell(x, w, h, text, fill, color, bold = false) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d3d9df';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x, y, w, h);
    ctx.font = (bold ? 'bold ' : '') + '10px "Segoe UI", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = x === margin ? 'left' : 'center';
    const lines = [''];
    for (const word of text.split(/\s+/)) {
      const next = (lines.at(-1) + ' ' + word).trim();
      if (lines.at(-1) && lines.length < Math.floor(h / 12) && ctx.measureText(next).width > w - 10) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    lines.forEach((line, i) => ctx.fillText(line, x + (x === margin ? 6 : w / 2),
      y + h / 2 + (i - (lines.length - 1) / 2) * 12, w - 10));
  }
  cell(margin, nameWidth, 62, 'Leerling', '#edf5fc', ink, true);
  let x = margin + nameWidth;
  for (const { title, span } of band.headers) {
    cell(x, step * span, 36, title, '#dceeff', blue, true);
    x += step * span;
  }
  y += 36;
  cols.forEach((col, i) => cell(margin + nameWidth + i * step, step, 26, col.name, '#edf5fc', ink, true));
  y += 26;
  function row(person, summary) {
    cell(margin, nameWidth, 20, person.name, summary ? '#dceeff' : '#f5f9fe', ink, true);
    cols.forEach(({ key }, i) => {
      const mark = person.scores[key];
      cell(margin + nameWidth + i * step, step, 20, mark?.text || '—',
        summary ? '#edf5fc' : 'white', mark?.low ? '#bc2537' : ink, summary || mark?.low);
    });
    y += 20;
  }
  pupils.forEach(person => row(person, false));
  if (last) summaries.forEach(person => row(person, true));
  ctx.textAlign = 'left';
}

// Each page references a single JPEG stream. Blob sizes give byte offsets for the PDF cross-reference table.
export async function councilPdf(tables, report) {
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.scale(2, 2);
  const objects = [null, '<< /Type /Catalog /Pages 2 0 R >>', null], pages = [];
  function stream(attrs, data) {
    return new Blob([`<< ${attrs} /Length ${data.size} >>\nstream\n`, data, '\nendstream']);
  }
  for (const table of tables) {
    const perPage = Math.ceil(table.pupils.length / Math.ceil(table.pupils.length / 32));
    for (const band of bands(table.groups)) {
      for (let first = 0; first < table.pupils.length; first += perPage) {
        const end = first + perPage;
        drawPage(ctx, table, report, band, table.pupils.slice(first, end), end >= table.pupils.length, pages.length + 1);
        const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.97));
        if (!image) throw new Error('Kan de PDF-pagina niet maken.');
        const id = objects.length;
        pages.push(id + ' 0 R');
        objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`,
          stream(`/Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, image),
          stream('', new Blob([`q ${width} 0 0 ${height} 0 0 cm /Im Do Q`])));
      }
    }
  }
  objects[2] = `<< /Type /Pages /Count ${pages.length} /Kids [${pages.join(' ')}] >>`;
  const parts = [new Blob(['%PDF-1.4\n%âãÏÓ\n'])];
  let offset = parts[0].size, xref = `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objects.length; i++) {
    xref += String(offset).padStart(10, '0') + ' 00000 n \n';
    const part = new Blob([i + ' 0 obj\n', objects[i], '\nendobj\n']);
    parts.push(part);
    offset += part.size;
  }
  return new Blob([...parts, xref, `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`], { type: 'application/pdf' });
}
