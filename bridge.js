// Serialized by Chrome and executed inside the user's existing Smartschool tab.
export async function smartschoolRpc(method, params, teacher, expectedOrigin) {
  try {
    if (!/^https:$/.test(location.protocol) || !/(^|\.)smartschool\.(be|nl)$/.test(location.hostname)) {
      throw new Error('Open eerst je aangemelde Smartschool-tab en klik daar op de extensie.');
    }
    if (expectedOrigin && location.origin !== expectedOrigin) throw new Error('De Smartschool-tab is van school veranderd. Verbind opnieuw.');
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
    } else if (!['getSessionUser', 'getNavigation', 'init', 'getEvaluations', 'getReportsResults'].includes(method)) {
      throw new Error('Deze Smartschool-aanvraag is niet toegestaan.');
    }
    const body = new URLSearchParams({
      rpc_method: method,
      rpc_params: JSON.stringify(params),
      rpc_requestType: 'requestData',
      rpc_sessionobj: JSON.stringify({ requestSource: 'skore-web', client_epoch: Math.floor(Date.now() / 1000), ...(teacher ? { teacher, restriction: 0 } : {}) })
    });
    const response = await fetch('/modules/Skore/backend/gradebook/rpc.php', {
      method: 'POST', credentials: 'same-origin', redirect: 'error', body, signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) throw new Error(`Smartschool antwoordt met HTTP ${response.status}.`);
    let data;
    try { data = await response.json(); } catch { throw new Error('Je sessie is verlopen of Skore is niet beschikbaar. Meld je opnieuw aan en open het puntenboek.'); }
    if (data.error || data.session === 0 || data.session === false || !Object.hasOwn(data, 'result')) {
      throw new Error('Smartschool weigerde de aanvraag. Controleer je sessie en toegang tot Skore.');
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
