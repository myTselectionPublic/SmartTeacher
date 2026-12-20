// Serialized by Chrome and executed inside the user's existing Smartschool tab.
export async function smartschoolRpc(method, params, teacher, expectedOrigin) {
  try {
    if (!/^https:$/.test(location.protocol) || !/(^|\.)smartschool\.(be|nl)$/.test(location.hostname)) {
      throw new Error('Open eerst je aangemelde Smartschool-tab en klik daar op de extensie.');
    }
    if (expectedOrigin && location.origin !== expectedOrigin) throw new Error('De Smartschool-tab is van school veranderd. Verbind opnieuw.');
    const council = method === 'councilReports' || method === 'councilDetail';
    const [classID, lvsID, reportID, kind, flag] = params;
    const id = value => /^[1-9]\d*$/.test(value);
    if (council && (!expectedOrigin || !id(teacher) || !id(classID))) throw new Error('Ongeldige klas voor de klassenraad.');
    // Keep remote HTML inert. Only structured text and identifiers cross the tab boundary.
    function fragment(html) {
      const template = document.createElement('template');
      template.innerHTML = html;
      return template.content;
    }
    let councilClass, councilParams;
    if (method === 'councilReports') {
      const dashboard = await fetch('/?module=LVS&file=classcouncil_dash&scID=' + classID, {
        credentials: 'same-origin', redirect: 'error', signal: AbortSignal.timeout(25000)
      });
      if (!dashboard.ok) throw new Error('Geen toegang tot het klasoverzicht van Skore klassenraad.');
      const node = fragment(await dashboard.text()).querySelector('[skoreClassID="' + classID + '"][classID]');
      councilClass = node?.getAttribute('classID');
      if (!id(councilClass)) throw new Error('Open Skore klassenraad en controleer je toegang tot deze klas.');
      councilParams = [String(classID)];
    } else if (method === 'councilDetail') {
      if (!id(lvsID) || !id(reportID) || !/^[a-z]$/i.test(kind) || !Number.isInteger(flag))
        throw new Error('Ongeldig rapport voor de klassenraad.');
      councilParams = ['rep_' + reportID, String(lvsID), Number(classID), kind, flag];
    }
    const create = method === 'saveEvaluation', grade = method === 'saveGrade', comment = method === 'saveType';
    if (comment) {
      const [type, column, row, text, routing, path] = params;
      if (!expectedOrigin || !(Number(teacher) > 0) || params.length !== 6 || type !== 'info' ||
          !/^\d+_info$/.test(column) || !/^pupil_\d+_\d+$/.test(row) || typeof text !== 'string' || !text.trim() ||
          !Array.isArray(routing) || routing.length !== 2 || routing[0] !== '1' || !/^[1-9]\d*$/.test(routing[1]) ||
          !Array.isArray(path) || path.length !== 2 || !path.every(id => /^\d+$/.test(id)))
        throw new Error('Ongeldige opdracht voor vakcommentaar.');
    } else if (create || grade) {
      if (!expectedOrigin || !(Number(teacher) > 0) || !Array.isArray(params) ||
        (create ? params.length !== 20 || params[0] !== 0 || params[2] !== teacher || params[12] !== 0 || params[19] !== 1
          : params.length !== 11 || !/^pupil_\d+_\d+$/.test(params[1]) || !/^\d+(\.\d+)?$/.test(params[2]) ||
            params[3] !== teacher || !(params[9] > 0 && params[10] > 0))) {
        throw new Error('Ongeldige Smartschool-opdracht.');
      }
    } else if (!council && !['getSessionUser', 'getNavigation', 'init', 'getEvaluations', 'getReportsResults'].includes(method)) {
      throw new Error('Deze Smartschool-aanvraag is niet toegestaan.');
    }
    const body = new URLSearchParams({
      rpc_method: council ? (method === 'councilReports' ? 'getReports' : 'getClassDetail') : method,
      rpc_params: JSON.stringify(councilParams ?? params),
      rpc_requestType: 'requestData',
      rpc_sessionobj: JSON.stringify({ requestSource: 'skore-web', client_epoch: Math.floor(Date.now() / 1000), ...(council ? { timelimit: null } : teacher ? { teacher, restriction: 0 } : {}) })
    });
    const response = await fetch(council ? '/?module=LVS&file=backend&function=RPC' : '/modules/Skore/backend/gradebook/rpc.php', {
      method: 'POST', credentials: 'same-origin', redirect: 'error', body, signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) throw new Error(`Smartschool antwoordt met HTTP ${response.status}.`);
    let data;
    try { data = await response.json(); } catch { throw new Error('Je sessie is verlopen of Skore is niet beschikbaar. Meld je opnieuw aan en open het puntenboek.'); }
    if (data.error || data.session === 0 || data.session === false || !Object.hasOwn(data, 'result')) {
      throw new Error('Smartschool weigerde de aanvraag. Controleer je sessie en toegang tot Skore.');
    }
    if (method === 'councilReports') {
      if (!Array.isArray(data.result)) throw new Error('Geen leesbare rapporten voor deze klas.');
      const reports = data.result.filter(r => Array.isArray(r) && id(r[1])).map(r => ({
        name: String(r[0]), id: String(r[1]), kind: r[3], flag: Number(r[4])
      }));
      return { ok: true, result: { lvsID: councilClass, reports }, origin: location.origin };
    }
    if (method === 'councilDetail') {
      const html = data.result?.[0];
      if (typeof html !== 'string') throw new Error('Geen leesbaar klasoverzicht ontvangen.');
      const doc = fragment(html);
      let subjects;
      try { subjects = JSON.parse(data.result[6])[classID]; } catch { /* Use visible subject headings. */ }
      const headers = [...doc.querySelectorAll('.classCouncilReportHeaderCont')];
      const columns = [];
      let group = -1;
      for (const node of doc.querySelectorAll('#columns [courseID][pos]')) {
        const course = node.getAttribute('courseID');
        if (columns.at(-1)?.course !== course) group++;
        const title = subjects?.[course]?.coursename || headers[group]?.textContent.trim() || 'Vak ' + (group + 1);
        columns.push({ course, title, name: node.textContent.trim(), key: course + '_' + node.getAttribute('pos') });
      }
      if (!columns.length || new Set(columns.map(c => c.key)).size !== columns.length)
        throw new Error('Geen eenduidige vakken gevonden in het klasoverzicht.');
      const pupils = new Map();
      for (const node of doc.querySelectorAll('#pupilTitles [dojoAttachPoint^="rowt_"]')) {
        const uid = node.getAttribute('dojoAttachPoint').slice(5);
        if (id(uid)) pupils.set(uid, { uid, name: (node.querySelector('.jbox-tooltip') ?? node).textContent.trim(), scores: {} });
      }
      const valid = new Set(columns.map(c => c.key));
      for (const node of doc.querySelectorAll('#pupilresults [uid][cid]')) {
        const pupil = pupils.get(node.getAttribute('uid')), key = node.getAttribute('cid');
        if (!pupil || !valid.has(key)) continue;
        pupil.scores[key] = { text: node.textContent.trim(), low: node.style.color === 'red' };
      }
      const summaries = [];
      for (const [type, name] of [['klasgem', 'Gemiddelde'], ['klasmed', 'Mediaan']]) {
        const row = doc.querySelector('[dojoAttachPoint="rowt_' + type + '"]')?.getAttribute('row');
        if (!row || !/^\d+$/.test(row)) continue;
        const scores = {};
        for (const node of doc.querySelectorAll('#classresults [row="' + row + '"][col]')) {
          const column = columns[Number(node.getAttribute('col'))];
          if (column) scores[column.key] = { text: node.textContent.trim() };
        }
        if (Object.keys(scores).length) summaries.push({ name, scores });
      }
      return { ok: true, result: { columns, pupils: [...pupils.values()], summaries }, origin: location.origin };
    }
    if (method === 'getReportsResults') {
      const stream = data.result?.results?.stream;
      if (!Array.isArray(stream)) throw new Error('Smartschool gaf geen leesbare rapportvelden terug.');
      const cells = stream.filter(cell => /^pupil_\d+_\d+$/.test(cell?.r) && cell.c === params[1][0] + '_info')
        .map(({ r, p, v }) => ({ r, p, v }));
      return { ok: true, result: { length: data.result.length, cells }, origin: location.origin };
    }
    // Keep only the routing fields needed to address each pupil's own evaluation.
    const result = method === 'getEvaluations' ? {
      head: data.result?.head, periodStatus: data.result?.periodStatus,
      details: { stream: (data.result?.details?.stream ?? [])
        .filter(cell => /^pupil_/.test(cell?.r))
        .map(({ r, c, v, p }) => ({ r, c, v, p: Array.isArray(p) ? p.slice(0, 4) : undefined })) }
    } : create ? { state: data.result?.state } : grade || comment ? { savedState: data.result?.savedState } : data.result;
    return { ok: true, result, origin: location.origin };
  } catch (error) { return { ok: false, error: error.message }; }
}
